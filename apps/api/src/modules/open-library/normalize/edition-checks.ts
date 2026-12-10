import { isFlaggedCover, isValidIsbn13, type Language, toLanguage } from "@shelfwise/shared";

import {
  type EditionDetails,
  reject,
  type Rejection,
  type SearchEdition,
} from "./open-library-records.js";

export function editionIsbn(edition: SearchEdition, details?: EditionDetails): string | null {
  const fromDetails = Array.isArray(details?.isbn_13) ? (details.isbn_13 as unknown[]) : [];
  for (const raw of [...fromDetails, ...(edition.isbn ?? [])]) {
    if (typeof raw === "string" && /^97[89]\d{10}$/.test(raw) && isValidIsbn13(raw)) return raw;
  }
  return null;
}

/** A work having a German edition doesn't make this one German. */
export function editionLanguage(
  edition: SearchEdition,
  details: EditionDetails,
  wanted: Language | undefined,
): Language | Rejection {
  const languageKeys = (details.languages ?? [])
    .map((l) => (typeof l.key === "string" ? l.key : ""))
    .filter(Boolean);
  const language = toLanguage(languageKeys.length > 0 ? languageKeys : (edition.language ?? []));
  if (!language) return reject("not an English or German edition");
  if (wanted && language !== wanted) return reject(`edition is in ${language}, not ${wanted}`);
  return language;
}

/**
 * The edition's own cover: a German edition shown with the English artwork would be wrong.
 * A flagged cover gives way to another of the edition's own; with none it's kept in the
 * record but never shown.
 */
export function editionCover(edition: SearchEdition, details: EditionDetails): number | Rejection {
  const covers = Array.isArray(details.covers)
    ? (details.covers as unknown[]).filter((c): c is number => typeof c === "number" && c > 0)
    : [];
  const candidates = [
    ...(edition.cover_i && edition.cover_i > 0 ? [edition.cover_i] : []),
    ...covers,
  ];
  return (
    candidates.find((id) => !isFlaggedCover(id)) ?? candidates[0] ?? reject("no edition cover")
  );
}
