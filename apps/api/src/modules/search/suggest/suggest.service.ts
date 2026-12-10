import { Injectable } from "@nestjs/common";
import {
  cacheTags,
  contract,
  isbnFromQuery,
  type SearchSuggestResponse,
  suggestGenres,
} from "@shelfwise/shared";

import { schemaFingerprint } from "../../../cache/cache-key.js";
import { ResponseCache } from "../../../cache/response-cache.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { GenresService } from "../../genres/genres.service.js";
import { suggestCards } from "./suggest-cards.js";
import { suggestedAuthors } from "./suggested-authors.js";
import { suggestedBookIds } from "./suggested-books.js";

export const SUGGEST_AUTHORS = 3;
export const SUGGEST_CACHE_TTL_SECONDS = 60;
const PREFIX = `suggest:v1:${schemaFingerprint(contract["search.suggest"].response)}:`;

/**
 * Fetched on every keystroke, so it uses only trigram indexes: no embedding, no parsing.
 * Matches start at word boundaries ("zz" isn't "Kinderkreuzzug"); a work's original title
 * counts as a title; one edition per work. Suggested authors fill the rest of the book
 * list, so a misspelt name ("Tolkein") still shows books. An ISBN shows only that edition.
 */
@Injectable()
export class SuggestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: ResponseCache,
    private readonly genres: GenresService,
  ) {}

  async suggest(query: string): Promise<SearchSuggestResponse> {
    const q = query.trim().replace(/\s+/g, " ");
    const key = PREFIX + q.toLowerCase();
    const cached = await this.cache.get<SearchSuggestResponse>(key);
    if (cached) return cached;

    const isbn = isbnFromQuery(q);
    if (isbn) {
      const book = await this.prisma.product.findFirst({
        where: { isbn, isActive: true },
        select: { id: true },
      });
      const books = book ? await suggestCards(this.prisma, [book.id]) : [];
      return { books, authors: [], genres: [] };
    }

    const [authors, tree] = await Promise.all([
      suggestedAuthors(this.prisma, q),
      this.genres.tree(),
    ]);
    const shown = authors.slice(0, SUGGEST_AUTHORS);
    const genres = tree.flatMap((parent) => [parent, ...parent.children]);
    const bookIds = await suggestedBookIds(
      this.prisma,
      q,
      shown.map((a) => a.id),
    );
    const result: SearchSuggestResponse = {
      books: await suggestCards(this.prisma, bookIds),
      authors: shown.map(({ id, slug, name }) => ({ id, slug, name })),
      genres: suggestGenres(q, genres).map(({ id, slug, name }) => ({ id, slug, name })),
    };
    await this.cache.set(key, result, {
      ttlSeconds: SUGGEST_CACHE_TTL_SECONDS,
      tags: [cacheTags.books, cacheTags.genres],
    });
    return result;
  }
}
