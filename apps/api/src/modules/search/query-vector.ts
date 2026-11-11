import { normalize } from "../../embeddings/embedding.service.js";

/**
 * How much of the "like X" query is X itself. The rest of the text ("but for adults")
 * steers it: enough to shift the neighbourhood, not enough to lose the book's character.
 */
export const LIKE_WEIGHT = 0.7;

/**
 * "books like The Hobbit but for adults" → the stored vector of The Hobbit, nudged toward
 * the embedding of "for adults". Both inputs are unit vectors; the blend is normalized
 * again so cosine distance stays comparable with every other query.
 */
export function blendQueryVector(
  like: readonly number[],
  rest: readonly number[] | null,
  likeWeight = LIKE_WEIGHT,
): number[] {
  if (!rest) return normalize(like);
  if (rest.length !== like.length) {
    throw new Error(`Can't blend ${like.length} and ${rest.length} dimensions`);
  }
  return normalize(like.map((x, i) => likeWeight * x + (1 - likeWeight) * rest[i]!));
}

/** pgvector's text form "[0.1,0.2,…]" → numbers. */
export function parseVector(text: string): number[] {
  const values = JSON.parse(text) as unknown;
  if (!Array.isArray(values) || !values.every((v) => typeof v === "number")) {
    throw new Error("Not a vector");
  }
  return values;
}
