import type { Edition } from "./edition-choice.js";
import type { Anchor, SimilarityRow } from "./similarity-ranking.js";

export const edition = (id: string, over: Partial<Edition> = {}): Edition => ({
  id,
  workId: `w-${id}`,
  language: "en",
  stock: 5,
  ratingAvg: 4,
  ratingCount: 10,
  ...over,
});

export const row = (
  id: string,
  anchorId: string,
  similarity: number,
  over: Partial<SimilarityRow> = {},
): SimilarityRow => ({
  ...edition(id),
  genreId: "g",
  genreParentId: null,
  anchorId,
  similarity,
  ...over,
});

export const anchor = (id: string, weight = 1): Anchor => ({ id, title: `Title ${id}`, weight });
