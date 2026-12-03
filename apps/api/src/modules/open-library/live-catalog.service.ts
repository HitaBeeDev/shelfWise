import { Injectable, Logger } from "@nestjs/common";
import { priceFor, slugify, stockFor } from "@shelfwise/shared";

import { AppConfig } from "../../config/config.module.js";
import { EmbeddingJobs } from "../../embeddings/embedding.jobs.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EmbeddingsQueue } from "../../queues/embeddings.queue.js";
import { RedisService } from "../../redis/redis.service.js";
import { authorNamesFrom } from "../products/author-names.js";
import type { ProviderBook } from "./book-provider.js";
import { textLanguage } from "./normalize.js";
import { OpenLibraryUnavailableError } from "./open-library.client.js";
import { OpenLibraryProvider } from "./open-library.provider.js";
import { OpenLibraryBusyError } from "./rate-limit.js";
import { BroadShelfClassifier } from "./shelve.js";

type Tx = Prisma.TransactionClient;

/** Books saved at once: a page of 24 in a few round trips without hogging the pool. */
const SAVE_CONCURRENCY = 4;
/** Tries per book when a row it needs was created at the same moment (saveOne). */
const SAVE_ATTEMPTS = 3;
/** Other print editions of a work added from its book page: one per language and format. */
const MAX_NEW_EDITIONS = 4;
/** Parent genres: where a book goes when nothing more specific is known. */
const BROAD_GENRES = new Set(["fiction", "non-fiction"]);
/** A book page's enrichment is done once a month at most. */
const ENRICHED_TTL_SECONDS = 30 * 24 * 3_600;

/**
 * ★ Live catalog (docs/DECISIONS.md D11): books found on Open Library become shop books
 * the moment a shopper sees them, so a cart line, a wishlist entry, an order and a review
 * can point at them like at any other book (they all reference a Product row).
 *
 * What a saved book holds: the Open Library work and edition identifiers (Work.openLibraryKey,
 * the ISBN), the edition's bibliographic facts as Open Library states them (title, authors,
 * pages, format, publisher, year, subjects, cover id; the image itself stays on Open
 * Library's servers), and the shop's own demo price and stock (priceFor / stockFor, the
 * same rules as the seed). Only books shoppers actually looked at are saved: a page of
 * results saves that page, never more.
 *
 * Saved books are never overwritten from Open Library: staff may have edited them, and
 * prices must not change under a cart. Only an empty description is filled in later.
 */
@Injectable()
export class LiveCatalogService {
  private readonly log = new Logger("LiveCatalog");
  readonly enabled: boolean;
  private genreIds: Promise<Map<string, string>> | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly provider: OpenLibraryProvider,
    private readonly embeddings: EmbeddingsQueue,
    private readonly embedNow: EmbeddingJobs,
    private readonly shelves: BroadShelfClassifier,
    private readonly redis: RedisService,
    config: AppConfig,
  ) {
    this.enabled = config.env.OPEN_LIBRARY_LIVE ?? config.env.NODE_ENV !== "test";
  }

  /**
   * The product id for each book, in the same order (null for one that can't be saved:
   * no shop genre for its subjects). Books already in the shop keep their row.
   */
  async save(
    books: readonly ProviderBook[],
    options: { embedNow?: boolean } = {},
  ): Promise<(string | null)[]> {
    if (books.length === 0) return [];
    const existing = await this.prisma.product.findMany({
      where: { isbn: { in: books.map((b) => b.isbn) } },
      select: { id: true, isbn: true },
    });
    const ids = new Map(existing.map((p) => [p.isbn, p.id]));
    const created: string[] = [];
    const toCreate = await this.shelveUnshelved(books.filter((b) => !ids.has(b.isbn)));
    for (let i = 0; i < toCreate.length; i += SAVE_CONCURRENCY) {
      const results = await Promise.all(
        toCreate.slice(i, i + SAVE_CONCURRENCY).map((book) => this.saveOne(book)),
      );
      results.forEach((result) => {
        if (!result) return;
        ids.set(result.isbn, result.id);
        if (result.created) created.push(result.id);
      });
    }
    if (created.length > 0) {
      this.log.log(`Saved ${created.length} book(s) from Open Library`);
      // Search candidates are ranked by meaning in this same request: embedded here, a few
      // ms each. Browsed books are embedded by the worker (never throws).
      const queued = options.embedNow ? await this.embedNowOrQueue(created) : created;
      if (queued.length > 0) await this.embeddings.enqueueIfChanged(queued);
    }
    return books.map((b) => ids.get(b.isbn) ?? null);
  }

  /**
   * ★ A live book's page, the first time it's opened: its description (the work's, when
   * the edition had none; one request) and its other English/German print editions (one
   * request), so "other formats" works. Cached, at most once a month per book, and never
   * fatal: Open Library being slow leaves the page as it is.
   */
  async enrich(productId: string): Promise<boolean> {
    if (!this.enabled) return false;
    const flag = `openlibrary:v1:enriched:${productId}`;
    if (this.redis.isReady && (await this.redis.exists(flag).catch(() => 0))) return false;
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        description: true,
        language: true,
        genre: { select: { slug: true } },
        tags: true,
        work: {
          select: {
            id: true,
            title: true,
            openLibraryKey: true,
            firstPublishedYear: true,
            editions: { select: { language: true, format: true } },
          },
        },
        authors: {
          orderBy: { position: "asc" },
          select: { author: { select: { name: true, openLibraryKey: true } } },
        },
      },
    });
    const workKey = product?.work.openLibraryKey;
    if (!product || !workKey) return false;

    let changed = false;
    try {
      if (!product.description.trim()) {
        const description = await this.provider.workDescription(workKey);
        // A work's description is mostly English; on a German edition it waits for a German one.
        if (description && textLanguage(description) === product.language) {
          await this.prisma.product.update({
            where: { id: product.id },
            data: { description },
            select: { id: true },
          });
          await this.embeddings.enqueueIfChanged([product.id]);
          changed = true;
        }
      }
      const editions = await this.provider.editions({
        workKey,
        workTitle: product.work.title,
        authors: product.authors.map((a) => ({
          name: a.author.name,
          key: a.author.openLibraryKey,
        })),
        firstPublishedYear: product.work.firstPublishedYear,
        tags: product.tags,
        genre: product.genre.slug,
      });
      const have = new Set(product.work.editions.map((e) => `${e.language}:${e.format}`));
      const wanted: ProviderBook[] = [];
      for (const edition of editions) {
        const kind = `${edition.language}:${edition.format}`;
        if (have.has(kind)) continue;
        have.add(kind);
        wanted.push(edition);
        if (wanted.length === MAX_NEW_EDITIONS) break;
      }
      if (wanted.length > 0) {
        const saved = await this.save(wanted);
        changed ||= saved.some(Boolean);
      }
    } catch (error) {
      if (error instanceof OpenLibraryUnavailableError || error instanceof OpenLibraryBusyError) {
        this.log.warn(`Book page enrichment skipped: ${error.message}`);
        return changed; // not flagged: tried again on a later visit
      }
      throw error;
    }
    if (this.redis.isReady) {
      await this.redis.set(flag, "1", "EX", ENRICHED_TTL_SECONDS).catch(() => undefined);
    }
    return changed;
  }

  /**
   * Books whose Open Library record has no subjects (common for German editions: all of
   * Fitzek's) get the genre the shop already shelves their author under: the commonest
   * among the author's other books on this page, else in the shop; failing that, fiction
   * or non-fiction by similarity when the lead is clear (shelve.ts). Which shelf a book goes
   * on is the shop's call, not bibliographic data; a book with no lead stays unshelved and
   * isn't saved.
   */
  private async shelveUnshelved(books: ProviderBook[]): Promise<ProviderBook[]> {
    if (books.every((b) => b.genre)) return books;
    const votes = new Map<string, Map<string, number>>();
    const vote = (author: string, genre: string) => {
      const counts = votes.get(author) ?? new Map<string, number>();
      counts.set(genre, (counts.get(genre) ?? 0) + 1);
      votes.set(author, counts);
    };
    for (const book of books) {
      // The broad shelves are fallbacks: only a specific genre is a lead.
      if (book.genre && !BROAD_GENRES.has(book.genre))
        book.authors.forEach((a) => vote(a.name, book.genre!));
    }
    const missing = [
      ...new Set(books.filter((b) => !b.genre).flatMap((b) => b.authors.map((a) => a.name))),
    ].filter((name) => !votes.has(name));
    if (missing.length > 0) {
      const rows = await this.prisma.productAuthor.findMany({
        where: { role: "AUTHOR", author: { name: { in: missing } } },
        select: {
          author: { select: { name: true } },
          product: { select: { genre: { select: { slug: true } } } },
        },
        take: 500,
      });
      rows.forEach((r) => {
        if (!BROAD_GENRES.has(r.product.genre.slug)) vote(r.author.name, r.product.genre.slug);
      });
    }
    const best = (author: string) =>
      [...(votes.get(author) ?? new Map<string, number>())].sort((a, b) => b[1] - a[1])[0]?.[0] ??
      null;
    const byAuthor = books.map((book) => {
      if (book.genre) return book;
      const genre = book.authors.map((a) => best(a.name)).find(Boolean) ?? null;
      return genre ? { ...book, genre } : book;
    });
    // No subjects and no known author: fiction or non-fiction by similarity, when clear.
    const left = byAuthor.filter((b) => !b.genre);
    if (left.length === 0) return byAuthor;
    const shelves = await this.shelves.classify(left);
    const decided = new Map(left.map((book, i) => [book.isbn, shelves[i]]));
    return byAuthor.map((book) => {
      const shelf = book.genre ? null : decided.get(book.isbn);
      return shelf ? { ...book, genre: shelf } : book;
    });
  }

  /** Embeds the books now; returns the ones that failed, for the queue to retry. */
  private async embedNowOrQueue(ids: string[]): Promise<string[]> {
    const failed: string[] = [];
    for (const id of ids) {
      try {
        await this.embedNow.embed(id);
      } catch (error) {
        this.log.warn(`Embedding ${id} now failed, queued instead: ${String(error)}`);
        failed.push(id);
      }
    }
    return failed;
  }

  /**
   * One new book in one transaction. A unique-key clash means someone saved a row this
   * book needs at the same moment: the book itself (then it's theirs), or its author or
   * work, which books of one page saved side by side all create (four of Percival
   * Everett's arrived at once and three were lost, 2026-12-03). Then it tries again,
   * finding that author or work in place.
   */
  private async saveOne(
    book: ProviderBook,
  ): Promise<{ isbn: string; id: string; created: boolean } | null> {
    const genreId = (await this.genres()).get(book.genre ?? "");
    if (!genreId) return null;
    for (let attempt = 1; ; attempt++) {
      try {
        const id = await this.prisma.$transaction((tx) => this.create(tx, book, genreId));
        return { isbn: book.isbn, id, created: true };
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
          throw error;
        }
        const row = await this.prisma.product.findUnique({
          where: { isbn: book.isbn },
          select: { id: true },
        });
        if (row) return { isbn: book.isbn, id: row.id, created: false };
        if (attempt === SAVE_ATTEMPTS) {
          this.log.warn(`Couldn't save ${book.isbn} (${book.title}): ${error.message}`);
          return null;
        }
      }
    }
  }

  private async create(tx: Tx, book: ProviderBook, genreId: string): Promise<string> {
    const work = await tx.work.upsert({
      where: { openLibraryKey: book.workKey },
      create: {
        title: book.workTitle,
        openLibraryKey: book.workKey,
        firstPublishedYear: book.firstPublishedYear,
      },
      update: {},
      select: { id: true },
    });
    const credits: { authorId: string; name: string }[] = [];
    for (const author of book.authors) {
      const id = await this.authorId(tx, author);
      if (!credits.some((c) => c.authorId === id))
        credits.push({ authorId: id, name: author.name });
    }
    const product = await tx.product.create({
      data: {
        slug: await this.freeSlug(tx, book),
        isbn: book.isbn,
        workId: work.id,
        genreId,
        title: book.title.slice(0, 300),
        subtitle: book.subtitle?.slice(0, 300) ?? null,
        description: book.description ?? "",
        format: book.format,
        pages: book.pages,
        language: book.language,
        publishedYear: book.publishedYear,
        publisher: book.publisher,
        tags: book.tags,
        coverId: book.coverId,
        priceCents: priceFor(book.isbn, book.format),
        stock: stockFor(book.isbn),
        // Followers of its authors aren't emailed about a book because someone browsed it.
        announcedAt: new Date(),
        authorNames: authorNamesFrom(credits.map((c, position) => ({ name: c.name, position }))),
        authors: {
          create: credits.map((c, position) => ({
            authorId: c.authorId,
            role: "AUTHOR" as const,
            position,
          })),
        },
      },
      select: { id: true },
    });
    return product.id;
  }

  /** The author by Open Library key, else by exact name, else a new one. */
  private async authorId(tx: Tx, author: ProviderBook["authors"][number]): Promise<string> {
    if (author.key) {
      const byKey = await tx.author.findUnique({
        where: { openLibraryKey: author.key },
        select: { id: true },
      });
      if (byKey) return byKey.id;
    }
    const byName = await tx.author.findFirst({
      where: { name: { equals: author.name, mode: "insensitive" } },
      select: { id: true, openLibraryKey: true },
    });
    if (byName && (!author.key || !byName.openLibraryKey)) {
      if (author.key) {
        await tx.author.update({
          where: { id: byName.id },
          data: { openLibraryKey: author.key },
          select: { id: true },
        });
      }
      return byName.id;
    }
    const base = slugify(author.name) || "author";
    let slug = base;
    for (let n = 2; await tx.author.findUnique({ where: { slug }, select: { id: true } }); n++) {
      slug = n === 2 && author.key ? `${base}-${author.key.toLowerCase()}` : `${base}-${n}`;
    }
    const created = await tx.author.create({
      data: { slug, name: author.name.slice(0, 200), openLibraryKey: author.key },
      select: { id: true },
    });
    return created.id;
  }

  /** "the-midnight-library-hardcover-de" like the seed, then "-<last 4 of ISBN>", then -2… */
  private async freeSlug(tx: Tx, book: ProviderBook): Promise<string> {
    const base =
      slugify(`${book.title} ${book.format} ${book.language}`) ||
      `book-${book.format.toLowerCase()}-${book.language}`;
    const taken = async (slug: string) =>
      Boolean(await tx.product.findUnique({ where: { slug }, select: { id: true } }));
    if (!(await taken(base))) return base;
    const second = `${base}-${book.isbn.slice(-4)}`;
    if (!(await taken(second))) return second;
    for (let n = 2; ; n++) if (!(await taken(`${second}-${n}`))) return `${second}-${n}`;
  }

  private genres(): Promise<Map<string, string>> {
    this.genreIds ??= this.prisma.genre
      .findMany({ select: { id: true, slug: true } })
      .then((rows) => new Map(rows.map((g) => [g.slug, g.id])))
      .catch((error: unknown) => {
        this.genreIds = undefined;
        throw error;
      });
    return this.genreIds;
  }
}
