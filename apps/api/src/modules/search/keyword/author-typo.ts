/**
 * Bare misspelt author names ("Tolkein"). Trigrams alone are too blunt for swapped letters
 * ("Tolkein" vs "Tolkien" is only 0.5 word similarity), so trigram candidates are confirmed
 * here word by word by edit distance.
 */

export const MAX_NAME_WORDS = 3;
/** Shorter words are initials or filler, never matched on their own. */
const MIN_WORD_LENGTH = 4;

const words = (text: string) =>
  (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .match(/\p{L}+/gu) ?? []
  ).filter((w) => w.length >= MIN_WORD_LENGTH);

/**
 * None in 4 letters ("Kong" isn't "King"), 1 in 5–7, 2 from 8.
 */
const allowedEdits = (word: string) => (word.length >= 8 ? 2 : word.length >= 5 ? 1 : 0);

/**
 * Optimal string alignment: swapping two neighbouring letters costs 1, so "tolkein" →
 * "tolkien" is 1, not 2.
 */
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i]![j] = Math.min(d[i]![j]!, d[i - 2]![j - 2]! + 1);
      }
    }
  }
  return d[a.length]![b.length]!;
}

export function isNameLike(query: string): boolean {
  const all = query.trim().split(/\s+/).filter(Boolean);
  return all.length <= MAX_NAME_WORDS && words(query).length > 0;
}

/**
 * Summed edits when every query word is a (possibly misspelt) word of the name; null
 * otherwise.
 */
export function authorTypoDistance(query: string, author: string): number | null {
  if (!isNameLike(query)) return null;
  const queryWords = words(query);
  const nameWords = words(author);
  let total = 0;
  for (const word of queryWords) {
    const best = Math.min(...nameWords.map((name) => editDistance(word, name)));
    if (!(best <= allowedEdits(word))) return null;
    total += best;
  }
  return total;
}
