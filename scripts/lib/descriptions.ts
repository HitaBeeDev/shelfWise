// Picks and cleans each edition's description (docs/DATA_SOURCES.md "Descriptions").
// Pure functions: the normalizer passes in what's cached; nothing here does I/O.

import type { DescriptionSource } from "@shelfwise/shared";

/** Open Library stores text either as a plain string or as `{ type: "/type/text", value }`. */
export type OpenLibraryText = string | { type?: string; value?: string } | null | undefined;

/** One entry of data/shelfwise-descriptions.json, keyed by ISBN-13. */
export interface ShelfwiseDescription {
  description: string;
  /** Only `true` entries are used: an LLM draft must be read and approved by a person. */
  checked: boolean;
}

/** Shorter than this is a label ("A novel.", "Fiction"), not a description. */
export const MIN_LENGTH = 80;
/** Paragraphs are kept until the text would pass this; the first one is always kept. */
export const MAX_LENGTH = 1_500;

export function openLibraryText(text: OpenLibraryText): string {
  if (typeof text === "string") return text;
  return text?.value ?? "";
}

/**
 * Cleans an Open Library description:
 * - markdown links → their text, reference definitions ("[1]: https://…") removed,
 *   "([source][1])" credits removed
 * - everything from a "----------" separator on (usually "Contains:" lists or links)
 * - credit lines ("Source: https://…", "--back cover", "(From https://…)",
 *   "--Description from www.amazon.com"), short link-only paragraphs, "Contains:" lists,
 *   escaped \* star ratings
 * - HTML tags and common entities, markdown **bold** / *italic*
 * - Windows line endings, runs of spaces, 3+ newlines
 * - paragraphs kept while the total stays under MAX_LENGTH: long Open Library entries
 *   often repeat the text in a second language ("…\n\nMientras su avión…").
 */
/**
 * A paragraph that only credits a source or points elsewhere: a short one with a link
 * ("www.cherylstrayed.com"), a "Contains:" list of links, "The ebook can be found …".
 */
function isCreditParagraph(paragraph: string): boolean {
  const hasLink = /https?:\/\/|www\.\S/i.test(paragraph);
  return (
    (hasLink && paragraph.length < 250) ||
    /^(?:contains|enthält)\s*:/i.test(paragraph) ||
    /^[*\s]+$/.test(paragraph) || // "***" scene breaks
    /^the ebook can be found/i.test(paragraph)
  );
}

export function cleanDescription(raw: string): string {
  const text = raw
    .replace(/\r\n?/g, "\n")
    .split(/^-{5,}\s*$/m)[0]!
    // Credit lines: "Source: https://www.dtv.de/…", "Quelle: …", "--back cover".
    .replace(/^\s*(?:source|quelle)\s*:.*$/gim, "")
    .replace(/^\s*-{2}\s*(?:back cover|front flap|from the publisher)\s*$/gim, "")
    .replace(/\s*-{2}\s*(?:back cover|front flap|from the publisher)\s*$/gim, "")
    // Escaped markdown (\*\*\*\*\* star ratings).
    .replace(/(?:\\\*)+/g, "")
    // HTML: block ends become paragraph breaks, every other tag goes, a few entities.
    .replace(/<\/(?:p|div|h\d|li)>|<br\s*\/?>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    // Markdown emphasis: **bold**, __bold__, *italic*, _italic_.
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=[\s.,;:!?)]|$)/g, "$1$2")
    .replace(/^\s*\[\d+\]:\s*\S+.*$/gm, "")
    .replace(/\(\s*\[(?:source|quelle)\]\[\d+\]\s*\)/gi, "")
    .replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, "$1")
    .replace(/\[([^\]]+)\]\[\d+\]/g, "$1")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();

  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) =>
      p
        // Trailing credits: "--Description from www.amazon.com", "(From https://…)",
        // "(Source: Wikipedia)", "— Wikipedia".
        .replace(/\s*[-—–]{1,2}\s*(?:description\s+)?from\s+\S+\s*$/i, "")
        .replace(/\s*\((?:from|source:?|quelle:?)\s[^)]*\)\s*$/i, "")
        .trim(),
    )
    .filter((p) => p !== "" && !isCreditParagraph(p));
  const kept: string[] = [];
  let length = 0;
  for (const paragraph of paragraphs) {
    if (kept.length > 0 && length + paragraph.length > MAX_LENGTH) break;
    kept.push(paragraph);
    length += paragraph.length;
  }
  return kept.join("\n\n");
}

/**
 * Open Library is a wiki and some descriptions are vandalized: casino and betting ads,
 * fake "customer support" phone numbers. A real book description has no links or
 * phone numbers, so any of these rejects the text (the next source is tried).
 */
const SPAM_PATTERNS: readonly RegExp[] = [
  /https?:\/\/|www\.\S/i,
  /\b\d{1,2}[-\s.]\d{3}[-\s.]\d{3}[-\s.]?\d{2,4}\b/, // phone numbers: 1-800-259-1705
  // Not "betting": "He's betting his life that he can…" is a real blurb.
  /\b(?:casino|bookmaker|sportsbook|cá cược|nhà cái|customer (?:service|support)|helpline|toll[- ]free)\b/i,
];

export function looksLikeSpam(text: string): boolean {
  return SPAM_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * A text that lost its subject: "Is a dystopian novel completed in 1921." (Zamyatin's
 * *Мы*: the edition record starts there, the title was cut off when it was copied).
 */
export function looksCutOff(text: string): boolean {
  // Case-sensitive, and only before an article: not "HAS THE DUKE FOUND A BRIDE?", not
  // the German "Was macht das Leben lebenswert?".
  return /^(?:Is|Was|Are|Were) (?:a|an|the)\s/.test(text.trim());
}

/** Common short words that mark a language; only the first 60 words are looked at. */
const MARKERS = {
  en: new Set("the and of is to in that with for his her was it as on".split(" ")),
  de: new Set("der die das und ist nicht ein eine mit sich von zu den auf für".split(" ")),
  fr: new Set("le la les des est une du et pour nous vous qui dans sur pas au aux ce".split(" ")),
  es: new Set("el los las y que por una del con se lo su sus como más".split(" ")),
} as const;

/**
 * A description in neither of the shop's languages: French or Spanish markers outnumber
 * English and German ones. *Die schönste Geschichte der Welt* (a German edition) had the
 * work's French blurb ("D'où venons-nous ?…"). Shared words ("de", "en", "a") aren't
 * markers, so a German or English text with a French title in it stays.
 */
export function looksForeign(text: string): boolean {
  const words = (text.toLowerCase().match(/[\p{L}']+/gu) ?? []).slice(0, 60);
  const count = (set: Set<string>) => words.filter((w) => set.has(w)).length;
  const ours = count(MARKERS.en) + count(MARKERS.de);
  const theirs = count(MARKERS.fr) + count(MARKERS.es);
  return theirs >= 3 && theirs > ours;
}

/**
 * Wikipedia text is CC BY-SA (credit + share-alike), unlike Open Library's own data, so
 * a description copied from it is skipped and the next source is used.
 */
export function isFromWikipedia(raw: string): boolean {
  return /wikipedia/i.test(raw);
}

export type DescriptionResult =
  | { description: string; descriptionSource: DescriptionSource; flawed?: true }
  | { rejected: "no description" };

/**
 * The description for one edition, in this order:
 *  1. the edition's own Open Library description: written for that edition, so it is
 *     in the edition's language (a German dtv paperback gets German text);
 *  2. the work's Open Library description (often English, shared by all editions);
 *  3. a Shelfwise-written one from data/shelfwise-descriptions.json, if `checked`.
 * Anything shorter than MIN_LENGTH after cleaning, spam or copied from Wikipedia doesn't
 * count. A text cut off at the start or in a third language (French, Spanish) counts
 * only as a last resort, after an approved Shelfwise description. With none, the book is
 * rejected and the normalizer logs it.
 */
export function resolveDescription(input: {
  edition?: OpenLibraryText;
  work?: OpenLibraryText;
  shelfwise?: ShelfwiseDescription | undefined;
}): DescriptionResult {
  /** A usable Open Library text that is cut off or in a third language: the last resort. */
  let flawed: string | null = null;
  for (const text of [input.edition, input.work]) {
    const raw = openLibraryText(text);
    if (isFromWikipedia(raw)) continue;
    const cleaned = cleanDescription(raw);
    if (cleaned.length < MIN_LENGTH || looksLikeSpam(cleaned)) continue;
    if (looksCutOff(cleaned) || looksForeign(cleaned)) {
      flawed ??= cleaned;
      continue;
    }
    return { description: cleaned, descriptionSource: "OPEN_LIBRARY" };
  }
  if (input.shelfwise?.checked) {
    const cleaned = cleanDescription(input.shelfwise.description);
    if (cleaned.length >= MIN_LENGTH)
      return { description: cleaned, descriptionSource: "SHELFWISE" };
  }
  // Better than dropping a well-known book from the catalog; `pnpm descriptions:todo`
  // lists these so a Shelfwise description can replace them.
  if (flawed) return { description: flawed, descriptionSource: "OPEN_LIBRARY", flawed: true };
  return { rejected: "no description" };
}
