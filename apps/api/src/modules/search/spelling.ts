import { editDistance } from "./keyword/author-typo.js";

/**
 * "Did you mean …?". Descriptions are part of the vocabulary so ordinary words ("cozy",
 * "über") count as known and are never "corrected".
 */

/** Folded word → the form to show ("zafon" → "zafón") and its frequency. */
export type Vocabulary = ReadonlyMap<string, { word: string; freq: number }>;

/** Shorter words aren't corrected: too many real words lie one letter apart. */
export const MIN_CORRECTED_LENGTH = 5;

export const fold = (text: string) => text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");

const allowedEdits = (word: string) => (word.length >= 8 ? 2 : 1);

/**
 * Fewest edits, then most used, then A–Z. Null when `word` is known, too short, or nothing
 * is close enough.
 */
export function correctWord(word: string, vocabulary: Vocabulary): string | null {
  const folded = fold(word);
  if (folded.length < MIN_CORRECTED_LENGTH || vocabulary.has(folded)) return null;
  const max = allowedEdits(folded);
  let best: { word: string; distance: number; freq: number } | null = null;
  for (const [candidate, { word: shown, freq }] of vocabulary) {
    if (Math.abs(candidate.length - folded.length) > max) continue;
    const distance = editDistance(folded, candidate);
    if (distance > max) continue;
    if (
      !best ||
      distance < best.distance ||
      (distance === best.distance && freq > best.freq) ||
      (distance === best.distance && freq === best.freq && shown < best.word)
    ) {
      best = { word: shown, distance, freq };
    }
  }
  return best?.word ?? null;
}

/**
 * Only words of `freeText` are corrected, so filter words ("unter", "Taschenbuch") are never
 * touched. Null when nothing changed.
 */
export function correctQuery(
  query: string,
  freeText: string,
  vocabulary: Vocabulary,
): string | null {
  const free = new Set(fold(freeText).match(/\p{L}+/gu) ?? []);
  let changed = false;
  const corrected = query.replace(/\p{L}+/gu, (word) => {
    if (!free.has(fold(word))) return word;
    const fix = correctWord(word, vocabulary);
    if (!fix) return word;
    changed = true;
    return /^\p{Lu}/u.test(word) ? fix.charAt(0).toUpperCase() + fix.slice(1) : fix;
  });
  return changed ? corrected : null;
}
