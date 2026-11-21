import { editDistance, MAX_NAME_WORDS } from "./author-typo.js";

/**
 * A bare publisher name as a query ("Diogenes", "dtv", "Kiepenheuer & Witsch"): the
 * publisher's books, most rated first (CHECKLIST 25.3). Pure; the candidates come from
 * a trigram pre-filter in KeywordSearchService.publisher().
 */

/**
 * Words that say "publisher" rather than which one: "Goldmann Verlag" is Goldmann,
 * "Penguin Books" is Penguin, "FISCHER Taschenbuch" is Fischer.
 */
const FILLER = new Set(
  [
    "verlag verlage verlags verlagsgesellschaft verlagsgruppe taschenbuch taschenbücher tb",
    "publisher publishers publishing books press group the der die das and und",
  ]
    .join(" ")
    .split(" "),
);

const fold = (text: string) => text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");

/** Meaningful words of a query or a publisher name: letters and digits, filler out. */
export function publisherWords(text: string): string[] {
  return (fold(text).match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (w) => w.length >= 2 && !FILLER.has(fold(w)),
  );
}

/** Typos allowed in a word: none up to 4 letters ("dtv", "btb"), 1 in 5–7, 2 from 8. */
const allowedEdits = (word: string) => (word.length >= 8 ? 2 : word.length >= 5 ? 1 : 0);

/**
 * How far `query` is from naming `publisher`, null when it doesn't:
 *
 * - every query word is a (possibly misspelt) word of the name, and
 * - the name's **first** word is one of them: "Heyne" names Heyne, but "house" does not
 *   name Random House. ("Wilhelm Heyne Verlag" is then only found by full text, where
 *   the publisher is in the tsvector.)
 *
 * Returns the summed edits ("Diogens" → Diogenes is 1). The caller drops stop words
 * first, so "one" never names the publisher One.
 */
export function publisherDistance(query: string, publisher: string): number | null {
  const queryWords = publisherWords(query);
  const nameWords = publisherWords(publisher);
  if (queryWords.length === 0 || queryWords.length > MAX_NAME_WORDS) return null;
  if (nameWords.length === 0) return null;
  let total = 0;
  let coversHead = false;
  for (const word of queryWords) {
    let best = Infinity;
    let bestIndex = -1;
    nameWords.forEach((name, i) => {
      const d = editDistance(word, name);
      if (d < best) [best, bestIndex] = [d, i];
    });
    if (best > allowedEdits(word)) return null;
    if (bestIndex === 0) coversHead = true;
    total += best;
  }
  return coversHead ? total : null;
}
