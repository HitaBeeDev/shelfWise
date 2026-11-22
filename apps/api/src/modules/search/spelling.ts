import { editDistance } from "./author-typo.js";

/**
 * "Did you mean …?" (CHECKLIST 25.3): a misspelt word of a zero-result query, swapped
 * for the nearest word the catalog uses. Pure; SpellingService loads the vocabulary.
 *
 * The vocabulary is every word of the active books' titles, subtitles and descriptions,
 * the works' original titles, author, series, genre and publisher names, with how often
 * each occurs. Descriptions make it big enough that ordinary words ("cozy", "über")
 * count as known and are never "corrected".
 */

/** Folded word → the form to show ("zafon" → "zafón") and how often the catalog uses it. */
export type Vocabulary = ReadonlyMap<string, { word: string; freq: number }>;

/** Shorter words aren't corrected: too many real words lie one letter apart. */
export const MIN_CORRECTED_LENGTH = 5;

export const fold = (text: string) => text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");

/** Typos a word may have, as for author names: 1 in 5–7 letters, 2 from 8. */
const allowedEdits = (word: string) => (word.length >= 8 ? 2 : 1);

/**
 * The catalog word nearest to `word`: fewest edits, then the most used, then A–Z. Null
 * when `word` is known, too short, or nothing is close enough.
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
 * `query` with its misspelt words corrected, or null when nothing changed. Only words of
 * `freeText` are looked at (what the parser left: the description, "by X", "like X"), so
 * filter words ("unter", "Taschenbuch") are never touched. The rest of the query stays as
 * typed; a capitalised word stays capitalised.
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
