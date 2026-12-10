import { Injectable } from "@nestjs/common";
import { type GenreRef, RELATED_GENRES_MAX, suggestGenres } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { GenresService } from "../genres/genres.service.js";
import { relaxForFallback } from "./fallback.js";
import type { HardFilterContext } from "./hard-filters.js";
import type { QueryParse } from "./query-parse/parsed-query.js";
import { MAX_UNSUPPORTED_VECTOR_DISTANCE } from "./relevance-floor.js";
import { VectorSearchService } from "./vector-search.service.js";

export const RELATED_GENRE_BOOKS = 10;
/** One stray book doesn't make a genre related. */
const RELATED_GENRE_MIN_BOOKS = 2;

/** What the spelling-corrected query found, when it found anything. */
export interface CorrectedSearch {
  query: string;
  semanticText: string;
  genre: string | undefined;
  productIds: string[];
}

/**
 * The genre the query names first, then genres shared by the corrected search's top
 * books, then by the nearest books by meaning, but only when those pass the relevance
 * floor, so nonsense gets no made-up genres.
 */
@Injectable()
export class RelatedGenres {
  constructor(
    private readonly prisma: PrismaService,
    private readonly genres: GenresService,
    private readonly vectors: VectorSearchService,
  ) {}

  async find(
    parse: QueryParse,
    ctx: HardFilterContext,
    vector: number[] | null,
    corrected: CorrectedSearch | null,
  ): Promise<GenreRef[]> {
    const [tree, nearest] = await Promise.all([
      this.genres.tree(),
      vector
        ? this.vectors.search(vector, relaxForFallback(parse.hard).hard, ctx, RELATED_GENRE_BOOKS)
        : Promise.resolve([]),
    ]);
    const all = tree.flatMap((parent) => [parent, ...parent.children]);
    const close =
      (nearest[0]?.distance ?? Infinity) <= MAX_UNSUPPORTED_VECTOR_DISTANCE
        ? nearest.map((hit) => hit.id)
        : [];
    const [fromCorrected, fromNearest] = await Promise.all([
      this.genresOf(corrected?.productIds ?? []),
      this.genresOf(close),
    ]);
    const asked = [parse.hard.genre, corrected?.genre];
    const ids = [
      ...all.filter((g) => asked.includes(g.slug)).map((g) => g.id),
      ...suggestGenres(corrected?.semanticText ?? parse.semanticText, all).map((g) => g.id),
      ...fromCorrected,
      ...fromNearest,
    ];
    const byId = new Map(all.filter((g) => g.bookCount > 0).map((g) => [g.id, g]));
    return [...new Set(ids)]
      .flatMap((id) => {
        const genre = byId.get(id);
        return genre ? [{ id: genre.id, slug: genre.slug, name: genre.name }] : [];
      })
      .slice(0, RELATED_GENRES_MAX);
  }

  /** Genres shared by enough of the given books, most common first. */
  private async genresOf(ids: string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: { genreId: true },
    });
    const counts = new Map<string, number>();
    for (const { genreId } of rows) counts.set(genreId, (counts.get(genreId) ?? 0) + 1);
    return [...counts]
      .filter(([, count]) => count >= RELATED_GENRE_MIN_BOOKS)
      .sort(([, a], [, b]) => b - a)
      .map(([id]) => id);
  }
}
