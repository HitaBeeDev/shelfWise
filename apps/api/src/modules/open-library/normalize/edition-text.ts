import type { Language } from "@shelfwise/shared";

import type { EditionDetails, SearchDoc } from "./open-library-records.js";

export function matchingDescription(text: string | undefined, language: Language): string | null {
  if (!text) return null;
  const said = textLanguage(text);
  return said === null || said === language ? text : null;
}

/**
 * The index lists everyone credited on any edition ("Leigh Bardugo, LitJoy"), so the
 * edition decides who is credited, but edition records misspell names ("A. H" for Ana
 * Huang), so the names come from the work.
 */
export function editionAuthors(
  doc: SearchDoc,
  details: EditionDetails | undefined,
): { name: string; key: string | null }[] {
  const work = (doc.author_name ?? [])
    .map((name, i) => ({ name: name.trim(), key: doc.author_key?.[i] ?? null }))
    .filter((a, i, all) => a.name && all.findIndex((b) => b.name === a.name) === i);
  const editionKeys = new Set(
    (details?.authors ?? []).flatMap((a) =>
      typeof a.key === "string" ? [a.key.replace("/authors/", "")] : [],
    ),
  );
  const credited = work.filter((a) => a.key !== null && editionKeys.has(a.key));
  return credited.length > 0 ? credited : work;
}

/**
 * Strips the markdown source notes and link sections Open Library appends.
 */
export function descriptionOf(raw: unknown): string | undefined {
  const text =
    typeof raw === "string"
      ? raw
      : raw && typeof raw === "object" && typeof (raw as { value?: unknown }).value === "string"
        ? (raw as { value: string }).value
        : "";
  const cleaned = text
    .split(/\n-{3,}\s*\n/)[0]!
    .replace(/\(\[source\]\[\d+\]\)/gi, "")
    .replace(/^\s*\[\d+\]:\s*\S+.*$/gm, "")
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return cleaned ? cleaned.slice(0, 10_000) : undefined;
}

const GERMAN_WORDS =
  /\b(?:und|der|die|das|nicht|ist|mit|sich|auf|eine?|dem|den|zu|von|für|wird|auch)\b/gi;
const ENGLISH_WORDS = /\b(?:and|the|of|to|is|with|her|his|that|for|in|a|an|this|from|will)\b/gi;

/**
 * By counting common function words; null when too short or mixed to tell. Keeps a work's
 * English blurb off a German edition's page.
 */
export function textLanguage(text: string): Language | null {
  const de = text.match(GERMAN_WORDS)?.length ?? 0;
  const en = text.match(ENGLISH_WORDS)?.length ?? 0;
  if (de + en < 8) return null;
  if (de >= en * 2) return "de";
  if (en >= de * 2) return "en";
  return null;
}
