import { Injectable } from "@nestjs/common";

import type { BookProvider, ProviderBook, ProviderPage, WorkRef } from "./book-provider.js";
import { descriptionOf } from "./normalize/edition-text.js";
import { OpenLibraryClient } from "./open-library.client.js";
import { OpenLibraryAnswerCache } from "./provider/answer-cache.service.js";
import {
  EDITIONS_TTL_SECONDS,
  hash,
  ISBN_TTL_SECONDS,
  KEY,
  MISS_TTL_SECONDS,
  SEARCH_TTL_SECONDS,
  WORK_TTL_SECONDS,
} from "./provider/cache-policy.js";
import { discoverMix } from "./provider/discover-mix.js";
import { OpenLibrarySearchPages } from "./provider/search-pages.service.js";
import { workEditionBooks, type WorkEditionEntry } from "./provider/work-editions.js";
import { type DiscoveryQuery, searchParams } from "./queries.js";

const EDITIONS_LIMIT = 50;
const WORK_KEY = /^OL\d+W$/;

/** Every Open Library answer the shop uses, cached; concurrent identical queries share one fetch. */
@Injectable()
export class OpenLibraryProvider implements BookProvider {
  constructor(
    private readonly client: OpenLibraryClient,
    private readonly pages: OpenLibrarySearchPages,
    private readonly cache: OpenLibraryAnswerCache,
  ) {}

  search(query: DiscoveryQuery, now = new Date()): Promise<ProviderPage> {
    const params = searchParams(query, now);
    params.sort(); // one cache entry whatever the parameter order
    return this.cache.cached(`${KEY}:search:${hash(params.toString())}`, SEARCH_TTL_SECONDS, () =>
      this.pages.fetchPage(params, query, now),
    );
  }

  async byIsbn(isbn: string, now = new Date()): Promise<ProviderBook | null> {
    return this.cache.cached(
      `${KEY}:isbn:${isbn}`,
      (book) => (book ? ISBN_TTL_SECONDS : MISS_TTL_SECONDS),
      async () => {
        const query = { isbn, sort: "popular", page: 1, limit: 1 } as const;
        const params = searchParams(query, now);
        params.delete("lang");
        const page = await this.pages.fetchPage(params, query, now);
        return page.books.find((b) => b.isbn === isbn) ?? null;
      },
    );
  }

  async workDescription(workKey: string): Promise<string | null> {
    if (!WORK_KEY.test(workKey)) return null;
    return this.cache.cached(`${KEY}:work-description:${workKey}`, WORK_TTL_SECONDS, async () => {
      const work = (await this.client.getJson(`/works/${workKey}.json`)) as {
        description?: unknown;
      } | null;
      return descriptionOf(work?.description) ?? null;
    });
  }

  async editions(work: WorkRef, now = new Date()): Promise<ProviderBook[]> {
    if (!WORK_KEY.test(work.workKey)) return [];
    return this.cache.cached(`${KEY}:editions:${work.workKey}`, EDITIONS_TTL_SECONDS, async () => {
      const body = (await this.client.getJson(
        `/works/${work.workKey}/editions.json?limit=${EDITIONS_LIMIT}`,
      )) as { entries?: WorkEditionEntry[] } | null;
      return workEditionBooks(body?.entries ?? [], work, now);
    });
  }

  /** The Discover mix (D11); see discover-mix.ts. */
  discover(
    base: Omit<DiscoveryQuery, "genre" | "subjects" | "page" | "limit">,
    page: number,
    perShelf: number,
    now = new Date(),
  ): Promise<ProviderPage & { shelfTotals: number[] }> {
    const { key, load } = discoverMix(this.pages, base, page, perShelf, now);
    return this.cache.cached(key, SEARCH_TTL_SECONDS, load);
  }
}
