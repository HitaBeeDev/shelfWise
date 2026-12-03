import { createHash } from "node:crypto";

import { Injectable, Logger } from "@nestjs/common";

import { RedisService } from "../../redis/redis.service.js";
import type { BookProvider, ProviderBook, ProviderPage, WorkRef } from "./book-provider.js";
import {
  descriptionOf,
  type EditionDetails,
  editionIsbn,
  normalizeResult,
  type SearchDoc,
} from "./normalize.js";
import { OpenLibraryClient } from "./open-library.client.js";
import { type DiscoveryQuery, searchParams } from "./queries.js";

/*
 * Cache lifetimes. Open Library's records change slowly and it asks clients to cache;
 * Redis (Upstash in production) runs `noeviction`, so everything expires on its own.
 * What's cached is what we derived (normalized books), a few KB a page, not raw responses.
 */
export const SEARCH_TTL_SECONDS = 6 * 3_600;
export const ISBN_TTL_SECONDS = 24 * 3_600;
export const MISS_TTL_SECONDS = 3_600;
export const WORK_TTL_SECONDS = 7 * 24 * 3_600;
export const EDITIONS_TTL_SECONDS = 24 * 3_600;

/** The Books API takes many ISBNs per call; Open Library's own examples batch ~50. */
const BOOKS_BATCH = 50;
/** Editions read per work: enough for its English and German print editions. */
const EDITIONS_LIMIT = 50;

const KEY = "openlibrary:v1";
const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 32);

/**
 * ★ Open Library as the shop's book provider (BookProvider). Two requests for a page of
 * discovery results, whatever its size up to 50: `search.json` with only the fields we
 * use, then one batched Books API call for those editions' own records (format, page
 * count, date, cover), which the search index doesn't hold. Never one request per book.
 *
 * Every result is cached in Redis by its exact query; the same query running twice at
 * once (two shoppers on a new page) is answered by one fetch.
 */
@Injectable()
export class OpenLibraryProvider implements BookProvider {
  private readonly log = new Logger("OpenLibraryProvider");
  private readonly pending = new Map<string, Promise<unknown>>();

  constructor(
    private readonly client: OpenLibraryClient,
    private readonly redis: RedisService,
  ) {}

  search(query: DiscoveryQuery, now = new Date()): Promise<ProviderPage> {
    const params = searchParams(query, now);
    params.sort(); // the same query in any parameter order is one cache entry
    return this.cached(`${KEY}:search:${hash(params.toString())}`, SEARCH_TTL_SECONDS, () =>
      this.fetchPage(params, query, now),
    );
  }

  async byIsbn(isbn: string, now = new Date()): Promise<ProviderBook | null> {
    return this.cached(
      `${KEY}:isbn:${isbn}`,
      (book) => (book ? ISBN_TTL_SECONDS : MISS_TTL_SECONDS),
      async () => {
        const params = searchParams({ isbn, sort: "popular", page: 1, limit: 1 }, now);
        // An ISBN names one edition: whatever its language, it's the one asked for.
        params.delete("lang");
        const page = await this.fetchPage(
          params,
          { isbn, sort: "popular", page: 1, limit: 1 },
          now,
        );
        return page.books.find((b) => b.isbn === isbn) ?? null;
      },
    );
  }

  async workDescription(workKey: string): Promise<string | null> {
    if (!/^OL\d+W$/.test(workKey)) return null;
    return this.cached(`${KEY}:work-description:${workKey}`, WORK_TTL_SECONDS, async () => {
      const work = (await this.client.getJson(`/works/${workKey}.json`)) as {
        description?: unknown;
      } | null;
      return descriptionOf(work?.description) ?? null;
    });
  }

  async editions(work: WorkRef, now = new Date()): Promise<ProviderBook[]> {
    if (!/^OL\d+W$/.test(work.workKey)) return [];
    return this.cached(`${KEY}:editions:${work.workKey}`, EDITIONS_TTL_SECONDS, async () => {
      const body = (await this.client.getJson(
        `/works/${work.workKey}/editions.json?limit=${EDITIONS_LIMIT}`,
      )) as { entries?: (EditionDetails & { key?: string; isbn_13?: string[] })[] } | null;
      const books: ProviderBook[] = [];
      for (const entry of body?.entries ?? []) {
        // An editions.json entry is the edition's full record: the same shape the Books
        // API returns, so it goes through the same rules with the work's own facts.
        const doc: SearchDoc = {
          key: work.workKey,
          title: work.workTitle,
          author_name: work.authors.map((a) => a.name),
          author_key: work.authors.map((a) => a.key ?? ""),
          ...(work.firstPublishedYear !== null && { first_publish_year: work.firstPublishedYear }),
          subject: work.tags,
          editions: {
            docs: [{ key: entry.key ?? "", isbn: entry.isbn_13 ?? [] }],
          },
        };
        const result = normalizeResult(doc, entry, {
          genre: work.genre,
          thisYear: now.getUTCFullYear(),
        });
        if (result.ok) books.push({ ...result.book, tags: work.tags, genre: work.genre });
      }
      return books;
    });
  }

  /** One search page → normalized books: the search, then one Books API call per 50. */
  private async fetchPage(
    params: URLSearchParams,
    query: DiscoveryQuery,
    now: Date,
  ): Promise<ProviderPage> {
    const body = (await this.client.getJson(`/search.json?${params.toString()}`)) as {
      numFound?: number;
      docs?: SearchDoc[];
    } | null;
    const docs = body?.docs ?? [];
    const isbns = [
      ...new Set(
        docs.flatMap((doc) => {
          const edition = doc.editions?.docs?.[0];
          const isbn = edition && editionIsbn(edition);
          return isbn ? [isbn] : [];
        }),
      ),
    ];
    const details = await this.editionDetails(isbns);

    const books: ProviderBook[] = [];
    const rejected: ProviderPage["rejected"] = [];
    const seen = new Set<string>();
    for (const doc of docs) {
      const edition = doc.editions?.docs?.[0];
      const isbn = edition && editionIsbn(edition);
      const result = normalizeResult(doc, isbn ? details.get(isbn) : undefined, {
        ...(query.language && { language: query.language }),
        genre: query.genre ?? null,
        thisYear: now.getUTCFullYear(),
      });
      const workKey = doc.key?.replace("/works/", "") ?? "?";
      if (!result.ok) {
        rejected.push({ workKey, title: doc.title ?? "", reason: result.reason });
      } else if (seen.has(result.book.workKey) || seen.has(result.book.isbn)) {
        rejected.push({ workKey, title: doc.title ?? "", reason: "duplicate" });
      } else {
        seen.add(result.book.workKey).add(result.book.isbn);
        books.push(result.book);
      }
    }
    if (rejected.length > 0) {
      this.log.debug(
        `${rejected.length}/${docs.length} dropped: ${rejected.map((r) => `${r.title} (${r.reason})`).join("; ")}`,
      );
    }
    return { total: body?.numFound ?? 0, books, rejected };
  }

  /** The Books API's record for each ISBN, batched. A missing ISBN has no entry. */
  private async editionDetails(isbns: string[]): Promise<Map<string, EditionDetails>> {
    const found = new Map<string, EditionDetails>();
    for (let i = 0; i < isbns.length; i += BOOKS_BATCH) {
      const batch = isbns.slice(i, i + BOOKS_BATCH);
      const bibkeys = batch.map((isbn) => `ISBN:${isbn}`).join(",");
      const body = (await this.client.getJson(
        `/api/books?bibkeys=${bibkeys}&format=json&jscmd=details`,
      )) as Record<string, { details?: EditionDetails }> | null;
      for (const isbn of batch) {
        const details = body?.[`ISBN:${isbn}`]?.details;
        if (details) found.set(isbn, details);
      }
    }
    return found;
  }

  /**
   * The cached value, or `load()` stored for `ttl` seconds. Concurrent calls for one key
   * share one load. Redis down or a bad entry: load and answer anyway (the cache is a
   * nicety; the rate limiter still protects Open Library).
   */
  private async cached<T>(
    key: string,
    ttl: number | ((value: T) => number),
    load: () => Promise<T>,
  ): Promise<T> {
    const running = this.pending.get(key) as Promise<T> | undefined;
    if (running) return running;
    const task = (async () => {
      if (this.redis.isReady) {
        const hit = await this.redis.get(key).catch(() => null);
        if (hit !== null) {
          try {
            return JSON.parse(hit) as T;
          } catch {
            // fall through and reload
          }
        }
      }
      const value = await load();
      if (this.redis.isReady) {
        const seconds = typeof ttl === "function" ? ttl(value) : ttl;
        await this.redis.set(key, JSON.stringify(value), "EX", seconds).catch(() => undefined);
      }
      return value;
    })().finally(() => this.pending.delete(key));
    this.pending.set(key, task);
    return task;
  }
}
