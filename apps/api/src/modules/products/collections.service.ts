import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  type AdminCollection,
  type AdminCollectionList,
  cacheTags,
  type Collection,
  type CollectionInput,
  type CollectionKind,
  type CollectionList,
} from "@shelfwise/shared";

import { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "./product-summary.js";

export const KIND_ORDER: Record<CollectionKind, number> = {
  STAFF_PICKS: 0,
  SEASONAL: 1,
  BOOK_CLUB: 2,
};

const NOT_FOUND = "No collection with that address.";

export function berlinToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(now);
}

const toDay = (d: Date | null) => d?.toISOString().slice(0, 10) ?? null;
const fromDay = (day: string) => (day ? new Date(`${day}T00:00:00Z`) : null);

export function isLive(c: { startsOn: Date | null; endsOn: Date | null }, day: string): boolean {
  const start = toDay(c.startsOn);
  const end = toDay(c.endsOn);
  return (!start || start <= day) && (!end || day <= end);
}

const liveWhere = (day: string): Prisma.CollectionWhereInput => {
  const d = fromDay(day)!;
  return {
    AND: [
      { OR: [{ startsOn: null }, { startsOn: { lte: d } }] },
      { OR: [{ endsOn: null }, { endsOn: { gte: d } }] },
    ],
  };
};

const publicSelect = {
  slug: true,
  kind: true,
  title: true,
  description: true,
  startsOn: true,
  items: {
    where: { product: { isActive: true } },
    orderBy: { position: "asc" },
    select: { note: true, product: { select: summarySelect } },
  },
} satisfies Prisma.CollectionSelect;
type PublicRow = Prisma.CollectionGetPayload<{ select: typeof publicSelect }>;

const toPublic = (row: PublicRow): Collection => ({
  slug: row.slug,
  kind: row.kind,
  title: row.title,
  description: row.description,
  books: row.items.map((i) => ({ book: toSummary(i.product), note: i.note })),
});

const adminSelect = {
  id: true,
  slug: true,
  kind: true,
  title: true,
  description: true,
  startsOn: true,
  endsOn: true,
  updatedAt: true,
  items: {
    orderBy: { position: "asc" },
    select: { note: true, product: { select: { ...summarySelect, isActive: true } } },
  },
} satisfies Prisma.CollectionSelect;
type AdminRow = Prisma.CollectionGetPayload<{ select: typeof adminSelect }>;

function toAdmin(row: AdminRow, day: string): AdminCollection {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    title: row.title,
    description: row.description,
    startsOn: toDay(row.startsOn),
    endsOn: toDay(row.endsOn),
    live: isLive(row, day),
    books: row.items.map(({ note, product: { isActive, ...product } }) => ({
      book: { ...toSummary(product), isActive },
      note,
    })),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function fieldError(status: 400 | 409, field: string, message: string): Error {
  const body = {
    statusCode: status,
    error: status === 400 ? "Bad Request" : "Conflict",
    message,
    details: { fieldErrors: { [field]: [message] } },
  };
  return status === 400 ? new BadRequestException(body) : new ConflictException(body);
}

/**
 */
@Injectable()
export class CollectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheInvalidationService,
  ) {}

  async live(day = berlinToday()): Promise<CollectionList> {
    const rows = await this.prisma.collection.findMany({
      where: liveWhere(day),
      orderBy: [{ startsOn: { sort: "desc", nulls: "last" } }, { title: "asc" }],
      select: publicSelect,
    });
    const items = rows
      .filter((r) => r.items.length > 0) // an empty shelf isn't worth a heading
      .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind])
      .map(toPublic);
    return { items };
  }

  async get(slug: string, day = berlinToday()): Promise<Collection> {
    const row = await this.prisma.collection.findFirst({
      where: { slug, ...liveWhere(day) },
      select: publicSelect,
    });
    // Same 404 as unknown, so no early peeks.
    if (!row) throw new NotFoundException(NOT_FOUND);
    return toPublic(row);
  }

  async adminList(day = berlinToday()): Promise<AdminCollectionList> {
    const rows = await this.prisma.collection.findMany({
      select: { ...adminSelect, items: false, _count: { select: { items: true } } },
    });
    const items = rows
      .map(({ _count, ...row }) => {
        const { books: _books, ...rest } = toAdmin({ ...row, items: [] }, day);
        return { ...rest, bookCount: _count.items };
      })
      .sort(
        (a, b) =>
          Number(b.live) - Number(a.live) ||
          KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
          (b.startsOn ?? "").localeCompare(a.startsOn ?? "") ||
          a.title.localeCompare(b.title),
      );
    return { items };
  }

  async adminGet(id: string): Promise<AdminCollection> {
    const row = await this.prisma.collection.findUnique({
      where: { id: uuidOr404(id) },
      select: adminSelect,
    });
    if (!row) throw new NotFoundException(NOT_FOUND);
    return toAdmin(row, berlinToday());
  }

  async create(input: CollectionInput): Promise<AdminCollection> {
    await this.checkBooks(input);
    const id = await this.write(async (tx) => {
      const row = await tx.collection.create({ data: fields(input), select: { id: true } });
      await tx.collectionItem.createMany({ data: items(row.id, input) });
      return row.id;
    });
    await this.cache.invalidate([cacheTags.collections]);
    return this.adminGet(id);
  }

  async update(id: string, input: CollectionInput): Promise<AdminCollection> {
    await this.adminGet(id);
    await this.checkBooks(input);
    await this.write(async (tx) => {
      await tx.collection.update({ where: { id }, data: fields(input), select: { id: true } });
      await tx.collectionItem.deleteMany({ where: { collectionId: id } });
      await tx.collectionItem.createMany({ data: items(id, input) });
    });
    await this.cache.invalidate([cacheTags.collections]);
    return this.adminGet(id);
  }

  async remove(id: string): Promise<void> {
    const { count } = await this.prisma.collection.deleteMany({ where: { id: uuidOr404(id) } });
    if (count === 0) throw new NotFoundException(NOT_FOUND);
    await this.cache.invalidate([cacheTags.collections]);
  }

  private async checkBooks(input: CollectionInput): Promise<void> {
    const ids = input.books.map((b) => b.productId);
    if (ids.some((id) => !UUID.test(id)))
      throw fieldError(400, "books", "Unknown book in the list.");
    const found = await this.prisma.product.count({ where: { id: { in: ids } } });
    if (found !== ids.length) throw fieldError(400, "books", "Unknown book in the list.");
  }

  private async write<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(fn);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw fieldError(409, "slug", "Another collection already uses this address.");
      }
      throw error;
    }
  }
}

const fields = (input: CollectionInput) => ({
  kind: input.kind,
  title: input.title,
  slug: input.slug,
  description: input.description || null,
  startsOn: fromDay(input.startsOn),
  endsOn: fromDay(input.endsOn),
});

const items = (collectionId: string, input: CollectionInput) =>
  input.books.map((b, position) => ({
    collectionId,
    productId: b.productId,
    position,
    note: b.note || null,
  }));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uuidOr404(id: string): string {
  if (!UUID.test(id)) throw new NotFoundException(NOT_FOUND);
  return id;
}
