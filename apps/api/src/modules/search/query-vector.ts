import { normalize } from "../../embeddings/embedding.service.js";

/**
 * The rest of the text ("but for adults") shifts the neighbourhood without losing the
 * book's character.
 */
export const LIKE_WEIGHT = 0.7;

/**
 * Re-normalised so cosine distance stays comparable with every other query.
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

export function parseVector(text: string): number[] {
  const values = JSON.parse(text) as unknown;
  if (!Array.isArray(values) || !values.every((v) => typeof v === "number")) {
    throw new Error("Not a vector");
  }
  return values;
}
