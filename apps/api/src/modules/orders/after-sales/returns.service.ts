import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  cacheTags,
  NO_SHIP_BACK,
  orderNumberSchema,
  type OrderReturn,
  RETURN_REASON_LABEL,
  RETURN_TRANSITIONS,
  returnEligibility,
  type returnInputSchema,
  type ReturnReason,
  type ReturnStatus,
} from "@shelfwise/shared";
import type { z } from "zod";

import { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import type { RequestUser } from "../../../common/request-user.js";
import { isUuid } from "../../../common/uuid.js";
import { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { EmailQueue } from "../../../queues/email.queue.js";
import { PaymentGateway } from "../../payments/payment-gateway.js";
import { A4, PdfDocument } from "../invoice/pdf.js";

type ReturnInput = z.output<typeof returnInputSchema>;
type Tx = Prisma.TransactionClient;

const NOT_FOUND = "No order with that number.";
/** Statuses whose refund counts as given (or on its way). */
const REFUNDING = new Set(["REFUND_STARTED", "REFUNDED"]);

interface ReturnRow {
  id: string;
  number: string;
  status: string;
  reason: string;
  resolution: string;
  description: string | null;
  items: unknown;
  refundCents: number;
  photos: unknown;
  history: unknown;
  createdAt: Date;
  order: { number: string };
}

const select = {
  id: true,
  number: true,
  status: true,
  reason: true,
  resolution: true,
  description: true,
  items: true,
  refundCents: true,
  photos: true,
  history: true,
  createdAt: true,
  order: { select: { number: true } },
} satisfies Prisma.ReturnRequestSelect;

export function toReturn(row: ReturnRow): OrderReturn {
  const reason = row.reason as ReturnReason;
  return {
    id: row.id,
    number: row.number,
    orderNumber: row.order.number,
    status: row.status as ReturnStatus,
    reason,
    resolution: row.resolution as OrderReturn["resolution"],
    description: row.description,
    items: row.items as OrderReturn["items"],
    refundCents: row.refundCents,
    photoCount: (row.photos as string[]).length,
    needsLabel: !NO_SHIP_BACK.includes(reason),
    history: row.history as OrderReturn["history"],
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * ★ Returns and claims (CHECKLIST 25.9): pick lines and quantities, a reason, photos,
 * refund or replacement. The shared `returnEligibility()` decides (14-day withdrawal from
 * delivery, defects within 30 days, "didn't arrive" once shipped); quantities can't exceed
 * what was bought minus earlier returns. An eligible request is approved at once (the
 * label is ready), and the shop moves it on: received (copies back in stock), refund
 * (a partial refund at the payment provider, one idempotency key per return), or a
 * replacement. Every step emails the customer.
 */
@Injectable()
export class ReturnsService {
  private readonly log = new Logger("Returns");

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGateway,
    private readonly emails: EmailQueue,
    private readonly cache: CacheInvalidationService,
  ) {}

  async list(user: RequestUser, number: string): Promise<{ returns: OrderReturn[] }> {
    const order = await this.ownOrder(user, number);
    const rows = await this.prisma.returnRequest.findMany({
      where: { orderId: order.id },
      select,
      orderBy: { createdAt: "desc" },
    });
    return { returns: rows.map(toReturn) };
  }

  async create(
    user: RequestUser,
    number: string,
    input: ReturnInput,
    now = new Date(),
  ): Promise<OrderReturn> {
    const created = await this.prisma.$transaction(async (tx) => {
      const order = await this.ownOrder(user, number, tx);
      const deliveredAt =
        order.shipments.length > 0 && order.shipments.every((s) => s.deliveredAt)
          ? new Date(Math.max(...order.shipments.map((s) => s.deliveredAt!.getTime())))
          : (order.statusEvents.find((e) => e.status === "DELIVERED")?.at ?? null);
      const shippedAt =
        order.shipments[0]?.shippedAt ??
        order.statusEvents.find((e) => e.status === "SHIPPED")?.at ??
        null;
      const eligible = returnEligibility({
        status: order.status,
        deliveredAt,
        shippedAt,
        reason: input.reason,
        now,
      });
      if (!eligible.ok) throw new ConflictException(eligible.message);

      // What is left to return per line, after earlier (not rejected) returns.
      const earlier = await tx.returnRequest.findMany({
        where: { orderId: order.id, status: { not: "REJECTED" } },
        select: { items: true },
      });
      const returned = new Map<string, number>();
      for (const r of earlier) {
        for (const i of r.items as { itemId: string; quantity: number }[]) {
          returned.set(i.itemId, (returned.get(i.itemId) ?? 0) + i.quantity);
        }
      }
      const items = input.items.map(({ itemId, quantity }) => {
        const line = order.items.find((l) => l.id === itemId);
        if (!line) throw new BadRequestException("A chosen book isn't on this order.");
        const left = line.quantity - (returned.get(itemId) ?? 0);
        if (quantity > left) {
          throw new ConflictException(
            left === 0
              ? `"${line.title}" was returned already.`
              : `Only ${left} of "${line.title}" can still be returned.`,
          );
        }
        return { itemId, title: line.title, quantity, unitPriceCents: line.unitPriceCents };
      });

      // The returned books; shipping too when everything goes back (withdrawal from the
      // whole order: § 357 (2) BGB refunds the standard delivery cost).
      const everything = order.items.every(
        (l) =>
          (returned.get(l.id) ?? 0) + (items.find((i) => i.itemId === l.id)?.quantity ?? 0) >=
          l.quantity,
      );
      const books = items.reduce((n, i) => n + i.unitPriceCents * i.quantity, 0);
      const shipping = everything ? order.shippingCents - order.shippingDiscountCents : 0;
      const refundCents =
        input.resolution === "REFUND"
          ? Math.min(books + shipping, order.totalCents - order.giftCardCents)
          : 0;

      const count = await tx.returnRequest.count({ where: { orderId: order.id } });
      const at = now.toISOString();
      return tx.returnRequest.create({
        data: {
          number: `RT-${order.number.slice(3)}-${count + 1}`,
          orderId: order.id,
          userId: user.id,
          // ★ Eligible means approved: the customer gets the label straight away.
          status: "APPROVED",
          reason: input.reason,
          resolution: input.resolution,
          description: input.description || null,
          items: items.map(({ itemId, title, quantity }) => ({ itemId, title, quantity })),
          refundCents,
          photos: input.photos,
          history: [
            { status: "REQUESTED", at },
            { status: "APPROVED", at },
          ],
        },
        select,
      });
    });
    await this.notify(created.id, "APPROVED");
    this.log.log(`Return ${created.number} for ${number}: ${input.reason}, ${input.resolution}`);
    return toReturn(created);
  }

  /** The return label (demo carrier) as a PDF, for the owner. */
  async label(
    user: RequestUser,
    number: string,
    id: string,
  ): Promise<{ filename: string; pdf: Buffer }> {
    const order = await this.ownOrder(user, number);
    const row = isUuid(id)
      ? await this.prisma.returnRequest.findFirst({ where: { id, orderId: order.id }, select })
      : null;
    if (!row) throw new NotFoundException("No return with that id.");
    const ret = toReturn(row);
    if (!ret.needsLabel) throw new ConflictException("Nothing needs to be sent back for this one.");
    if (ret.status === "REJECTED") throw new ConflictException("This return wasn't accepted.");
    return {
      filename: `Retourenschein-${ret.number}.pdf`,
      pdf: returnLabel(ret, order.shippingAddress as Record<string, string>),
    };
  }

  async adminList(): Promise<{ returns: OrderReturn[] }> {
    const rows = await this.prisma.returnRequest.findMany({
      where: { status: { in: ["REQUESTED", "APPROVED", "RECEIVED", "REFUND_STARTED"] } },
      select,
      orderBy: { createdAt: "asc" },
      take: 200,
    });
    return { returns: rows.map(toReturn) };
  }

  /**
   * The shop moves a return on, by `RETURN_TRANSITIONS`. RECEIVED puts the copies back in
   * stock; REFUND_STARTED asks the payment provider for a partial refund (after the
   * commit, keyed by the return) and, once it accepts, the return is REFUNDED.
   */
  async adminUpdate(id: string, status: ReturnStatus): Promise<OrderReturn> {
    if (!isUuid(id)) throw new NotFoundException("No return with that id.");
    let refund: { pi: string; orderId: string; cents: number; before: number } | null = null;
    let restocked: string[] = [];
    await this.prisma.$transaction(async (tx) => {
      const [row] = await tx.$queryRaw<{ status: string; orderId: string }[]>`
        SELECT status, order_id::text AS "orderId" FROM return_requests
        WHERE id = ${id}::uuid FOR UPDATE`;
      if (!row) throw new NotFoundException("No return with that id.");
      const from = row.status as ReturnStatus;
      if (!RETURN_TRANSITIONS[from].includes(status)) {
        throw new ConflictException(`A return that is ${from} can't become ${status}.`);
      }
      const ret = await tx.returnRequest.findUniqueOrThrow({ where: { id }, select });
      if (status === "RECEIVED" && !NO_SHIP_BACK.includes(ret.reason as ReturnReason)) {
        restocked = await this.restock(tx, ret.items as { itemId: string; quantity: number }[]);
      }
      if (status === "REFUND_STARTED") {
        const order = await tx.order.findUniqueOrThrow({
          where: { id: row.orderId },
          select: { status: true, stripePaymentIntentId: true },
        });
        if (
          !["PAID", "FULFILLED", "SHIPPED", "DELIVERED"].includes(order.status) ||
          !order.stripePaymentIntentId
        ) {
          throw new ConflictException("Only a paid order can be refunded.");
        }
        const others = await tx.returnRequest.aggregate({
          where: { orderId: row.orderId, id: { not: id }, status: { in: [...REFUNDING] } },
          _sum: { refundCents: true },
        });
        refund = {
          pi: order.stripePaymentIntentId,
          orderId: row.orderId,
          cents: ret.refundCents,
          before: others._sum.refundCents ?? 0,
        };
      }
      await this.append(tx, id, status);
    });

    if (refund) {
      const { pi, orderId, cents, before } = refund;
      if (cents > 0) await this.gateway.refundAmount(pi, orderId, cents, `return-${id}`, before);
      await this.prisma.$transaction((tx) => this.append(tx, id, "REFUNDED"));
    }
    if (restocked.length > 0) {
      await this.cache.invalidate([
        cacheTags.books,
        ...restocked.map((slug) => cacheTags.book(slug)),
      ]);
    }
    const row = await this.prisma.returnRequest.findUniqueOrThrow({ where: { id }, select });
    await this.notify(id, row.status);
    return toReturn(row);
  }

  private async append(tx: Tx, id: string, status: ReturnStatus): Promise<void> {
    const row = await tx.returnRequest.findUniqueOrThrow({
      where: { id },
      select: { history: true },
    });
    await tx.returnRequest.update({
      where: { id },
      data: {
        status,
        history: [...(row.history as object[]), { status, at: new Date().toISOString() }],
      },
      select: { id: true },
    });
  }

  private async restock(tx: Tx, items: { itemId: string; quantity: number }[]): Promise<string[]> {
    const lines = await tx.orderItem.findMany({
      where: { id: { in: items.map((i) => i.itemId) } },
      select: { id: true, productId: true },
    });
    const slugs: string[] = [];
    for (const item of [...items].sort((a, b) => a.itemId.localeCompare(b.itemId))) {
      const productId = lines.find((l) => l.id === item.itemId)?.productId;
      if (!productId) continue;
      const [row] = await tx.$queryRaw<{ slug: string }[]>`
        UPDATE products SET stock = stock + ${item.quantity}, updated_at = now()
        WHERE id = ${productId}::uuid RETURNING slug`;
      if (row) slugs.push(row.slug);
    }
    return slugs;
  }

  private notify(returnId: string, status: string): Promise<void> {
    return this.emails
      .enqueueNotice({ notice: "return", refId: returnId, key: status })
      .catch((error: unknown) => this.log.error(`Return notice not queued: ${String(error)}`));
  }

  private async ownOrder(user: RequestUser, number: string, db: Tx | PrismaService = this.prisma) {
    const order = orderNumberSchema.safeParse(number).success
      ? await db.order.findUnique({
          where: { number },
          select: {
            id: true,
            number: true,
            userId: true,
            status: true,
            shippingCents: true,
            shippingDiscountCents: true,
            totalCents: true,
            giftCardCents: true,
            shippingAddress: true,
            items: { select: { id: true, title: true, quantity: true, unitPriceCents: true } },
            shipments: {
              select: { shippedAt: true, deliveredAt: true },
              orderBy: { shippedAt: "asc" },
            },
            statusEvents: { select: { status: true, at: true } },
          },
        })
      : null;
    if (!order || order.userId !== user.id) throw new NotFoundException(NOT_FOUND);
    return order;
  }
}

/**
 * ★ A return label (demo carrier): sender, the shop's returns address, the return number
 * and a barcode-like strip drawn from it. Prints on A4 like a real "Retourenschein".
 */
export function returnLabel(ret: OrderReturn, from: Record<string, string>): Buffer {
  const pdf = new PdfDocument({ title: `Return label ${ret.number}`, author: "Shelfwise (demo)" });
  const x = 70;
  pdf.box(x - 14, 60, A4.width - 2 * (x - 14), 360, 0.97);
  pdf.text(x, 90, "DHL Retoure (demo label)", { size: 18, bold: true });
  pdf.text(x, 108, "Not a real shipping label: Shelfwise is a portfolio project.", {
    size: 9,
    gray: 0.4,
  });
  pdf.text(x, 140, "From", { size: 9, gray: 0.4 });
  [from.fullName, from.line1, from.line2, `${from.postalCode ?? ""} ${from.city ?? ""}`]
    .filter(Boolean)
    .forEach((line, i) => pdf.text(x, 156 + i * 13, line!, { size: 11 }));
  pdf.text(330, 140, "To", { size: 9, gray: 0.4 });
  ["Shelfwise Retouren (Demo)", "Musterstraße 1", "10115 Berlin"].forEach((line, i) =>
    pdf.text(330, 156 + i * 13, line, { size: 11, bold: i === 0 }),
  );
  // A barcode-looking strip from the return number (decorative, not a real symbology).
  let bx = x;
  for (const char of ret.number.repeat(3)) {
    const code = char.charCodeAt(0);
    const w = 1 + (code % 3);
    pdf.box(bx, 250, w, 60, 0);
    bx += w + 1 + (code % 2);
    if (bx > A4.width - x) break;
  }
  pdf.text(x, 330, ret.number, { size: 14, bold: true });
  pdf.text(x, 360, `Order ${ret.orderNumber} · ${RETURN_REASON_LABEL[ret.reason]}`, { size: 10 });
  pdf.text(
    x,
    378,
    ret.items
      .map((i) => `${i.quantity} × ${i.title}`)
      .join(", ")
      .slice(0, 110),
    { size: 9, gray: 0.35 },
  );
  pdf.text(x, 450, "How to send it back", { size: 13, bold: true });
  [
    "1. Pack the books safely, with this page inside.",
    "2. Stick the label (top half) on the parcel, or show the return number at the counter.",
    "3. Hand it in at any DHL Packstation or Postfiliale within 14 days. Postage is on us.",
    "We refund you as soon as the parcel reaches us; you'll get an email at every step.",
  ].forEach((line, i) => pdf.text(x, 472 + i * 16, line, { size: 10 }));
  return pdf.toBuffer();
}
