import { authorTypoDistance } from "../keyword/author-typo.js";

const fold = (text: string) => text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");

export const TYPO_TIER = 2;

/**
 * Lower is better: 0 the name starts with the query, 1 a later word does, then 2 + edits
 * for a misspelt name. Ignores accents. Text in the middle of a word doesn't match ("der"
 * isn't "Wilder").
 */
export function authorTier(query: string, name: string): number | null {
  const q = fold(query.trim());
  const n = fold(name);
  if (n.startsWith(q)) return 0;
  const words = n.split(/[\s.-]+/).filter(Boolean);
  // From a later word on: "ruiz zaf" → "Carlos Ruiz Zafón".
  if (words.some((_, i) => i > 0 && words.slice(i).join(" ").startsWith(q))) return 1;
  const distance = authorTypoDistance(query, name);
  return distance === null ? null : TYPO_TIER + distance;
}
