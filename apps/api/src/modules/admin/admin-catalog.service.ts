import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  type AdminBook,
  adminBookSchema,
  type Author,
  type AuthorInput,
  type AuthorRef,
  type BookInput,
  type BookUpdateInput,
  cacheTags,
  type PageQuery,
  slugify,
  type UpdateStockInput,
  type Work,
  type WorkInput,
} from "@shelfwise/shared";

import { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import { findPage } from "../../common/pagination.js";
import { escapeLike } from "../../common/sql.js";
import { isUuid } from "../../common/uuid.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EmbeddingsQueue } from "../../queues/embeddings.queue.js";
import { InventoryQueue } from "../../queues/inventory.queue.js";
import { authorSelect, toAuthor } from "../authors/author-row.js";
import { authorNamesFrom } from "../products/author-names.js";
import {
  editionDetailsData,
  editionDetailsSelect,
  toEditionDetails,
} from "../products/edition-details.js";
import { summarySelect, toSummary } from "../products/product-summary.js";
import { readOnlineSelect, toReadOnline } from "../products/read-online.js";

type Tx = Prisma.TransactionClient;

const AUTHOR_PICKER_LIMIT = 10;
const AUTHOR_SIMILARITY = 0.4;

/** Field errors, so the form shows them on the field. */
function fieldError(status: 400 | 409, field: string, message: string): Error {
  const body = {
    statusCode: status,
    error: status === 400 ? "Bad Request" : "Conflict",
    message,
    details: { fieldErrors: { [field]: [message] } },
  };
  return status === 400 ? new BadRequestException(body) : new ConflictException(body);
}

const ISBN_TAKEN = "A book with this ISBN already exists.";

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

const workSelect = {
  id: true,
  title: true,
  openLibraryKey: true,
  firstPublishedYear: true,
} as const;

const adminBookSelect = {
  id: true,
  slug: true,
  isbn: true,
  workId: true,
  title: true,
  subtitle: true,
  description: true,
  format: true,
  pages: true,
  language: true,
  publishedYear: true,
  publisher: true,
  priceCents: true,
  stock: true,
  outOfPrint: true,
  lowStockThreshold: true,
  isActive: true,
  tags: true,
  coverId: true,
  ...readOnlineSelect,
  ...editionDetailsSelect,
  authorNames: true,
  ratingAvg: true,
  ratingCount: true,
  createdAt: true,
  updatedAt: true,
  genre: { select: { id: true, slug: true, name: true } },
  images: {
    where: { position: 0 },
    orderBy: { id: "asc" },
    take: 1,
    select: { url: true, publicId: true, alt: true },
  },
  authors: {
    orderBy: [{ position: "asc" }, { role: "asc" }],
    select: {
      role: true,
      position: true,
      author: { select: { id: true, slug: true, name: true } },
    },
  },
} satisfies Prisma.ProductSelect;

/**
 * Editions are never hard-deleted because orders point at them. Slugs never change, so
 * links keep working.
 */
@Injectable()
export class AdminCatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheInvalidationService,
    private readonly embeddings: EmbeddingsQueue,
    private readonly inventory: InventoryQueue,
  ) {}

  /** Includes inactive editions; most recently changed first. */
  async listBooks(query: PageQuery & { q?: string; active: "true" | "false" | "all" }) {
    const where: Prisma.ProductWhereInput = {
      ...(query.active !== "all" && { isActive: query.active === "true" }),
      ...(query.q && {
        OR: [
          { title: { contains: query.q, mode: "insensitive" } },
          { authorNames: { contains: query.q, mode: "insensitive" } },
          { isbn: { contains: query.q.replace(/[\s-]/g, "") } },
        ],
      }),
    };
    const page = await findPage(query, {
      count: () => this.prisma.product.count({ where }),
      fetch: (window) =>
        this.prisma.product.findMany({
          where,
          select: { ...summarySelect, isbn: true, isActive: true, updatedAt: true },
          orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
          ...window,
        }),
    });
    return {
      items: page.items.map(({ isbn, isActive, updatedAt, ...product }) => ({
        ...toSummary(product),
        isbn,
        isActive,
        updatedAt: updatedAt.toISOString(),
      })),
      pageInfo: page.pageInfo,
    };
  }

  async getBook(id: string): Promise<AdminBook> {
    const row = isUuid(id)
      ? await this.prisma.product.findUnique({ where: { id }, select: adminBookSelect })
      : null;
    if (!row) throw new NotFoundException("No book with that id.");
    const {
      images,
      createdAt,
      updatedAt,
      readOnlineAccess,
      readOnlineUrl,
      editionFeatures,
      heightMm,
      widthMm,
      depthMm,
      weightGrams,
      readingAgeMin,
      tableOfContents,
      editorialReviews,
      ...book
    } = row;
    const cover = images[0] ?? null;
    return adminBookSchema.parse({
      ...book,
      ...toEditionDetails({
        editionFeatures,
        heightMm,
        widthMm,
        depthMm,
        weightGrams,
        readingAgeMin,
        tableOfContents,
        editorialReviews,
      }),
      coverUrl: cover?.url ?? null,
      readOnline: toReadOnline({ readOnlineAccess, readOnlineUrl }),
      customCover: cover,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    });
  }

  async createBook(input: BookInput): Promise<AdminBook> {
    const id = await this.writeBook(async (tx) => {
      await this.assertIsbnFree(tx, input.isbn);
      await this.assertGenre(tx, input.genreId);
      const credits = await this.credits(tx, input.authors);
      const workId = await this.resolveWork(tx, input.work);
      const slug = await this.freeBookSlug(tx, input);
      const product = await tx.product.create({
        data: {
          slug,
          isbn: input.isbn,
          workId,
          genreId: input.genreId,
          title: input.title,
          subtitle: input.subtitle,
          description: input.description,
          format: input.format,
          pages: input.pages,
          language: input.language,
          publishedYear: input.publishedYear,
          publisher: input.publisher,
          tags: input.tags,
          priceCents: input.priceCents,
          stock: input.stock,
          lowStockThreshold: input.lowStockThreshold,
          isActive: input.isActive,
          coverId: input.coverId,
          ...editionDetailsData(input),
          authorNames: credits.authorNames,
          authors: { create: credits.rows },
          ...(input.customCover && { images: { create: { ...input.customCover, position: 0 } } }),
        },
        select: { id: true },
      });
      return product.id;
    });
    await this.cache.invalidate(await this.bookTags(id));
    await this.embeddings.enqueueIfChanged([id]);
    await this.inventory.enqueueStockCheck([id]); // may start below its threshold
    return this.getBook(id);
  }

  async updateBook(id: string, input: BookUpdateInput): Promise<AdminBook> {
    await this.getBook(id);
    const before = await this.bookTags(id); // the old genre, work and authors need clearing too
    await this.writeBook(async (tx) => {
      if (input.isbn !== undefined) await this.assertIsbnFree(tx, input.isbn, id);
      if (input.genreId !== undefined) await this.assertGenre(tx, input.genreId);
      const credits = input.authors && (await this.credits(tx, input.authors));
      const workId = input.work && (await this.resolveWork(tx, input.work));
      const {
        work: _w,
        authors: _a,
        customCover,
        editionFeatures,
        dimensions,
        weightGrams,
        readingAgeMin,
        ...fields
      } = input;
      if (credits) await tx.productAuthor.deleteMany({ where: { productId: id } });
      if (customCover !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id, position: 0 } });
      }
      await tx.product.update({
        where: { id },
        data: {
          ...fields,
          ...editionDetailsData({ editionFeatures, dimensions, weightGrams, readingAgeMin }),
          ...(workId && { workId }),
          ...(credits && { authorNames: credits.authorNames, authors: { create: credits.rows } }),
          ...(customCover && { images: { create: { ...customCover, position: 0 } } }),
        },
        select: { id: true },
      });
      return id;
    });
    await this.cache.invalidate([...before, ...(await this.bookTags(id))]);
    await this.embeddings.enqueueIfChanged([id]);
    // Stock, threshold, re-activation and price changes can all trigger alerts or emails.
    if (
      input.stock !== undefined ||
      input.lowStockThreshold !== undefined ||
      input.isActive !== undefined ||
      input.priceCents !== undefined
    ) {
      await this.inventory.enqueueStockCheck([id]);
    }
    return this.getBook(id);
  }

  /**
   * `add` is an atomic increment, so a checkout taking a copy at the same moment is never
   * lost.
   */
  async updateStock(id: string, input: UpdateStockInput): Promise<void> {
    const data =
      input.mode === "add"
        ? { stock: { increment: input.quantity } }
        : input.mode === "set"
          ? { stock: input.stock }
          : { lowStockThreshold: input.lowStockThreshold };
    const { count } = isUuid(id)
      ? await this.prisma.product.updateMany({ where: { id }, data })
      : { count: 0 };
    if (count === 0) throw new NotFoundException("No book with that id.");
    await this.cache.invalidate(await this.bookTags(id));
    await this.inventory.enqueueStockCheck([id]);
  }

  /** Soft delete: orders keep pointing at it. */
  async deactivateBook(id: string): Promise<void> {
    const { count } = isUuid(id)
      ? await this.prisma.product.updateMany({ where: { id }, data: { isActive: false } })
      : { count: 0 };
    if (count === 0) throw new NotFoundException("No book with that id.");
    await this.cache.invalidate(await this.bookTags(id));
  }

  /** Exact name first, then containing, then close spellings. */
  async searchAuthors(q: string): Promise<{ items: AuthorRef[] }> {
    const text = q.trim();
    const contains = `%${escapeLike(text)}%`;
    const items = await this.prisma.$queryRaw<AuthorRef[]>`
      SELECT a.id::text, a.slug, a.name
      FROM authors a
      WHERE a.name ILIKE ${contains} OR word_similarity(${text}, a.name) >= ${AUTHOR_SIMILARITY}
      ORDER BY lower(a.name) = lower(${text}) DESC,
               a.name ILIKE ${contains} DESC,
               word_similarity(${text}, a.name) DESC,
               a.name, a.id
      LIMIT ${AUTHOR_PICKER_LIMIT}
    `;
    return { items };
  }

  async createAuthor(input: AuthorInput): Promise<Author> {
    const slug = await this.freeSlug(slugify(input.name) || "author", async (s) =>
      Boolean(await this.prisma.author.findUnique({ where: { slug: s }, select: { id: true } })),
    );
    const author = await this.prisma.author.create({
      data: { slug, name: input.name, bio: input.bio },
      select: authorSelect,
    });
    await this.cache.invalidate([cacheTags.author(slug)]);
    return toAuthor(author);
  }

  /**
   * Rewrites `authorNames` on every credited edition in the same transaction, so search
   * never shows the old name.
   */
  async updateAuthor(id: string, input: Partial<AuthorInput>): Promise<Author> {
    if (!isUuid(id)) throw new NotFoundException("No author with that id.");
    const renamed: string[] = [];
    const author = await this.prisma.$transaction(async (tx) => {
      const before = await tx.author.findUnique({ where: { id }, select: { name: true } });
      if (!before) throw new NotFoundException("No author with that id.");
      const author = await tx.author.update({ where: { id }, data: input, select: authorSelect });
      if (input.name !== undefined && input.name !== before.name) {
        const products = await tx.product.findMany({
          where: { authors: { some: { authorId: id } } },
          select: {
            id: true,
            authors: { select: { position: true, author: { select: { name: true } } } },
          },
        });
        for (const p of products) {
          renamed.push(p.id);
          await tx.product.update({
            where: { id: p.id },
            data: {
              authorNames: authorNamesFrom(
                p.authors.map((c) => ({ name: c.author.name, position: c.position })),
              ),
            },
            select: { id: true },
          });
        }
      }
      return author;
    });
    await this.cache.invalidate([cacheTags.author(author.slug), cacheTags.books]);
    await this.embeddings.enqueueIfChanged(renamed);
    return toAuthor(author);
  }

  async createWork(input: WorkInput): Promise<Work> {
    const work = await this.prisma.work.create({ data: input, select: workSelect });
    await this.cache.invalidate([cacheTags.work(work.id)]);
    return work;
  }

  /** Includes the parent genre, whose list includes its children's books. */
  private async bookTags(id: string): Promise<string[]> {
    const book = await this.prisma.product.findUnique({
      where: { id },
      select: {
        slug: true,
        workId: true,
        genre: { select: { slug: true, parent: { select: { slug: true } } } },
        authors: { select: { author: { select: { slug: true } } } },
      },
    });
    if (!book) return [];
    return [
      cacheTags.books,
      cacheTags.genres,
      cacheTags.book(book.slug),
      cacheTags.work(book.workId),
      cacheTags.genre(book.genre.slug),
      ...(book.genre.parent ? [cacheTags.genre(book.genre.parent.slug)] : []),
      ...book.authors.map((c) => cacheTags.author(c.author.slug)),
    ];
  }

  /** An ISBN another request took meanwhile becomes the same 409. */
  private async writeBook(fn: (tx: Tx) => Promise<string>): Promise<string> {
    try {
      return await this.prisma.$transaction(fn);
    } catch (error) {
      if (isUniqueViolation(error)) throw fieldError(409, "isbn", ISBN_TAKEN);
      throw error;
    }
  }

  private async assertIsbnFree(tx: Tx, isbn: string, exceptId?: string): Promise<void> {
    const other = await tx.product.findUnique({ where: { isbn }, select: { id: true } });
    if (other && other.id !== exceptId) throw fieldError(409, "isbn", ISBN_TAKEN);
  }

  private async assertGenre(tx: Tx, genreId: string): Promise<void> {
    const genre =
      isUuid(genreId) &&
      (await tx.genre.findUnique({ where: { id: genreId }, select: { id: true } }));
    if (!genre) throw fieldError(400, "genreId", "Choose a genre from the list.");
  }

  private async credits(tx: Tx, authors: BookInput["authors"]) {
    const pairs = new Set(authors.map((a) => `${a.authorId}:${a.role}`));
    if (pairs.size !== authors.length) {
      throw fieldError(400, "authors", "Each author can have each role only once.");
    }
    const ids = [...new Set(authors.map((a) => a.authorId))];
    const found = ids.every((id) => isUuid(id))
      ? await tx.author.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })
      : [];
    const names = new Map(found.map((a) => [a.id, a.name]));
    if (names.size !== ids.length)
      throw fieldError(400, "authors", "Choose authors from the list.");
    const rows = authors.map((a, position) => ({ authorId: a.authorId, role: a.role, position }));
    return {
      rows,
      authorNames: authorNamesFrom(
        rows.map((r) => ({ name: names.get(r.authorId)!, position: r.position })),
      ),
    };
  }

  private async resolveWork(tx: Tx, work: BookInput["work"]): Promise<string> {
    if ("title" in work) {
      return (await tx.work.create({ data: { title: work.title }, select: { id: true } })).id;
    }
    const found =
      isUuid(work.id) &&
      (await tx.work.findUnique({ where: { id: work.id }, select: { id: true } }));
    if (!found) throw fieldError(400, "work", "Choose a work from the list.");
    return work.id;
  }

  private freeBookSlug(tx: Tx, input: Pick<BookInput, "title" | "format" | "isbn">) {
    const base = `${slugify(input.title) || "book"}-${input.format.toLowerCase()}`;
    const taken = async (slug: string) =>
      Boolean(await tx.product.findUnique({ where: { slug }, select: { id: true } }));
    return this.freeSlug(base, taken, `${base}-${input.isbn.slice(-4)}`);
  }

  private async freeSlug(
    base: string,
    taken: (slug: string) => Promise<boolean>,
    second?: string,
  ): Promise<string> {
    const candidates = [base, ...(second ? [second] : [])];
    for (const slug of candidates) if (!(await taken(slug))) return slug;
    const stem = candidates[candidates.length - 1]!;
    for (let n = 2; ; n++) {
      const slug = `${stem}-${n}`;
      if (!(await taken(slug))) return slug;
    }
  }
}
