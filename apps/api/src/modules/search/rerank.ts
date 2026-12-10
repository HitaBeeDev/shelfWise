import type { WorkResult } from "./group-by-work.js";
import { SHORT_PAGES } from "./query-parse/reading-facets.js";

/**
 * In units of the fused score: #1 in one list is worth 1/61 ≈ 0.0164 and one rank step
 * near the top ≈ 0.00027, so boosts reorder neighbours but can't lift a poor match over
 * a good one.
 */
export interface RerankWeights {
  rating: number;
  ratingConfidenceAt: number;
  stockDepth: number;
  stockDepthFullAt: number;
  preferShort: number;
  preferHardcover: number;
}

export const RERANK: Readonly<RerankWeights> = {
  /** Full weight from `ratingConfidenceAt` ratings. */
  rating: 0.0015,
  ratingConfidenceAt: 20,
  /** A few copies left ranks a little below a full shelf. */
  stockDepth: 0.0005,
  stockDepthFullAt: 10,
  preferShort: 0.003,
  preferHardcover: 0.002,
};

export interface SoftPreferences {
  preferShort: boolean;
  preferHardcover: boolean;
}

export type BoostName = "rating" | "stockDepth" | "preferShort" | "preferHardcover";

export interface RerankedResult extends WorkResult {
  finalScore: number;
  boosts: Partial<Record<BoostName, number>>;
}

/**
 * Ratings count from 3 stars: a 5-star book gains, a 1-star book loses, unrated is
 * neutral, and a single review carries little weight.
 */
export function rerank(
  results: readonly WorkResult[],
  soft: SoftPreferences,
  weights: Readonly<RerankWeights> = RERANK,
): RerankedResult[] {
  return results
    .map((result, index) => {
      const { edition } = result;
      const boosts: Partial<Record<BoostName, number>> = {};
      const confidence = Math.min(1, edition.ratingCount / weights.ratingConfidenceAt);
      const stars = Math.max(-1, Math.min(1, (edition.ratingAvg - 3) / 2));
      if (edition.ratingCount > 0 && stars !== 0)
        boosts.rating = weights.rating * stars * confidence;
      boosts.stockDepth =
        weights.stockDepth * Math.min(1, Math.max(0, edition.stock) / weights.stockDepthFullAt);
      if (soft.preferShort && edition.pages < SHORT_PAGES) boosts.preferShort = weights.preferShort;
      if (soft.preferHardcover && edition.format === "HARDCOVER") {
        boosts.preferHardcover = weights.preferHardcover;
      }
      const total = Object.values(boosts).reduce((sum, b) => sum + b, 0);
      return { ...result, boosts, finalScore: result.score + total, index };
    })
    .sort((a, b) => b.finalScore - a.finalScore || a.index - b.index)
    .map(({ index: _index, ...result }) => result);
}
