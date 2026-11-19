import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";
import {
  type AdminSpecialOrder,
  normalizeSpecialOrderIsbn,
  normalizeSpecialOrderText,
  type Paginated,
  SPECIAL_ORDER_OPEN_LIMIT,
  type SpecialOrder,
  type SpecialOrderInput,
  type SpecialOrderList,
  type SpecialOrderStatus,
  type UpdateSpecialOrderInput,
} from "@shelfwise/shared";

import { pageInfoFor, pageWindow } from "../../common/pagination.js";
import type { RequestUser } from "../../common/request-user.js";
import { AppConfig } from "../../config/config.module.js";
import { Prisma } from "../../generated/prisma/client.js";
import { EmailJobs, specialOrderOf } from "../../mail/email.jobs.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderSpecialOrderAnswer } from "../../mail/templates/special-order.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EMAIL_JOBS, EmailQueue, type SpecialOrderEmailJob } from "../../queues/email.queue.js";

export const SIGN_IN = "Sign in to ask us to order a book.";
const NOT_FOUND = "No such request.";
/** A customer's own list is short; this only stops a runaway page. */
const LIST_LIMIT = 100;

const select = {
  id: true,
  title: true,
  author: true,
  isbn: true,
  format: true,
  note: true,
  status: true,
  staffNote: true,
  answeredAt: true,
  createdAt: true,
  product: { select: { slug: true, title: true, isActive: true } },
} satisfies Prisma.SpecialOrderRequestSelect;
type Row = Prisma.SpecialOrderRequestGetPayload<{ select: typeof select }>;

const adminSelect = {
  ...select,
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.SpecialOrderRequestSelect;

function view(row: Row): SpecialOrder {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    isbn: row.isbn,
    format: row.format,
    note: row.note,
    status: row.status,
    staffNote: row.staffNote,
    // A withdrawn book can't be bought: the answer stands, without the link.
    book:
      row.status === "AVAILABLE" && row.product?.isActive
        ? { slug: row.product.slug, title: row.product.title }
        : null,
    createdAt: row.createdAt.toISOString(),
    answeredAt: row.answeredAt?.toISOString() ?? null,
  };
}

/**
 * ★ Special orders (CHECKLIST 25.1): a signed-in customer asks for a book that isn't in
 * the catalog (signed-in only, like back-in-stock requests: the account's email is
 * verified, and the answer goes there). Staff answer in the admin panel:
 *
 * - AVAILABLE: they added the book to the catalog; the request links to it by ISBN.
 * - UNAVAILABLE: they can't get it, with a reason.
 * - OPEN: an answer taken back.
 *
 * Each AVAILABLE / UNAVAILABLE answer emails the customer once (job id = request + answer
 * time; composed when sent, so an answer replaced in the meantime is skipped). The
 * customer removes a request by deleting it, so nothing is kept that they don't see.
 */
@Injectable()
export class SpecialOrdersService implements OnModuleInit {
  private readonly log = new Logger("SpecialOrders");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
    private readonly emailJobs: EmailJobs,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.specialOrderAnswer, (d) =>
      this.answerEmail(specialOrderOf(d)),
    );
  }

  /* ── Customer ───────────────────────────────────────────────────────────── */

  async list(user: RequestUser | null): Promise<SpecialOrderList> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const rows = await this.prisma.specialOrderRequest.findMany({
      where: { userId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: LIST_LIMIT,
      select,
    });
    return { items: rows.map(view) };
  }

  async create(user: RequestUser | null, input: SpecialOrderInput): Promise<SpecialOrder> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const open = await this.prisma.specialOrderRequest.count({
      where: { userId: user.id, status: "OPEN" },
    });
    if (open >= SPECIAL_ORDER_OPEN_LIMIT) {
      throw new ConflictException(
        `You have ${SPECIAL_ORDER_OPEN_LIMIT} open requests. Wait for an answer or remove one first.`,
      );
    }
    const row = await this.prisma.specialOrderRequest.create({
      data: {
        userId: user.id,
        title: input.title.trim(),
        author: normalizeSpecialOrderText(input.author),
        isbn: normalizeSpecialOrderIsbn(input.isbn),
        format: input.format === "ANY" ? null : input.format,
        note: normalizeSpecialOrderText(input.note),
      },
      select,
    });
    return view(row);
  }

  /** Idempotent: an unknown id (already removed) is fine; someone else's is a 404. */
  async remove(user: RequestUser | null, id: string): Promise<void> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const row = await this.prisma.specialOrderRequest.findUnique({
      where: { id: uuidOr404(id) },
      select: { userId: true },
    });
    if (!row) return;
    if (row.userId !== user.id) throw new NotFoundException(NOT_FOUND);
    await this.prisma.specialOrderRequest.deleteMany({ where: { id, userId: user.id } });
  }

  /* ── Admin ──────────────────────────────────────────────────────────────── */

  async adminList(query: {
    page: number;
    limit: number;
    status?: SpecialOrderStatus;
  }): Promise<Paginated<AdminSpecialOrder>> {
    const where = query.status ? { status: query.status } : {};
    const [rows, totalItems] = await Promise.all([
      this.prisma.specialOrderRequest.findMany({
        where,
        // Open first (the enum's order), oldest first: the work queue.
        orderBy: [{ status: "asc" }, { createdAt: "asc" }, { id: "asc" }],
        ...pageWindow(query),
        select: adminSelect,
      }),
      this.prisma.specialOrderRequest.count({ where }),
    ]);
    return {
      items: rows.map((r) => ({ ...view(r), customer: r.user })),
      pageInfo: pageInfoFor(query, totalItems),
    };
  }

  async answer(id: string, input: UpdateSpecialOrderInput): Promise<AdminSpecialOrder> {
    const existing = await this.prisma.specialOrderRequest.findUnique({
      where: { id: uuidOr404(id) },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException(NOT_FOUND);

    // One UPDATE with the plain column (a relation `disconnect` is a second statement,
    // and the row in between would break the answer CHECK).
    let data: Prisma.SpecialOrderRequestUncheckedUpdateInput;
    if (input.status === "OPEN") {
      data = { status: "OPEN", staffNote: null, productId: null, answeredAt: null };
    } else {
      let productId: string | null = null;
      if (input.status === "AVAILABLE") {
        const book = await this.prisma.product.findFirst({
          where: { isbn: input.isbn, isActive: true },
          select: { id: true },
        });
        if (!book) {
          const message = "No active book with this ISBN in the catalog. Add it first.";
          throw new BadRequestException({
            statusCode: 400,
            error: "Bad Request",
            message,
            details: { fieldErrors: { isbn: [message] } },
          });
        }
        productId = book.id;
      }
      data = {
        status: input.status,
        staffNote: normalizeSpecialOrderText(input.staffNote),
        productId,
        answeredAt: new Date(),
      };
    }

    const row = await this.prisma.specialOrderRequest.update({
      where: { id },
      data,
      select: adminSelect,
    });
    if (row.answeredAt) {
      // After the write: a lost email doesn't undo the answer, which the customer also
      // sees on their requests page.
      try {
        await this.emails.enqueueSpecialOrderAnswer({
          specialOrderId: row.id,
          answeredAt: row.answeredAt.toISOString(),
        });
      } catch (error) {
        this.log.warn(`Answer email for ${row.id} not queued: ${(error as Error).message}`);
      }
    }
    return { ...view(row), customer: row.user };
  }

  async answerEmail({
    specialOrderId,
    answeredAt,
  }: SpecialOrderEmailJob): Promise<MailMessage | null> {
    const row = await this.prisma.specialOrderRequest.findUnique({
      where: { id: specialOrderId },
      select: {
        ...select,
        user: { select: { email: true, name: true } },
        product: {
          select: {
            slug: true,
            title: true,
            isActive: true,
            authorNames: true,
            priceCents: true,
          },
        },
      },
    });
    // Removed, reopened, or answered again since: this answer is no longer the one.
    if (!row?.answeredAt || row.answeredAt.toISOString() !== answeredAt) return null;
    let book = null;
    const origin = this.config.env.WEB_ORIGIN[0]!;
    if (row.status === "AVAILABLE") {
      if (!row.product?.isActive) return null; // withdrawn before the email went out
      book = {
        title: row.product.title,
        authorNames: row.product.authorNames,
        priceCents: row.product.priceCents,
        // The shop's book page (apps/web `routes.book`).
        url: `${origin}/book/${encodeURIComponent(row.product.slug)}`,
      };
    }
    const email = await renderSpecialOrderAnswer({
      name: row.user.name,
      request: { title: row.title, author: row.author },
      staffNote: row.staffNote,
      // The shop's requests page (apps/web `routes.accountSpecialOrders`).
      requestsUrl: `${origin}/account/special-orders`,
      book,
    });
    return {
      to: row.user.email,
      ...email,
      idempotencyKey: `special-order/${row.id}/${row.answeredAt.getTime()}`,
    };
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ids are UUIDs; anything else can't exist (and Postgres would refuse to compare it). */
function uuidOr404(id: string): string {
  if (!UUID.test(id)) throw new NotFoundException(NOT_FOUND);
  return id;
}
