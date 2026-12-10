import { type BookFormat, toFormat, toPages, toYear } from "@shelfwise/shared";

import {
  type EditionDetails,
  reject,
  type Rejection,
  type SearchDoc,
  type SearchEdition,
  str,
} from "./open-library-records.js";

const PAGES = { min: 16, max: 3_000 } as const;

export function editionFormat(
  edition: SearchEdition,
  details: EditionDetails,
): BookFormat | Rejection {
  const statedFormat =
    str(details.physical_format) ??
    str(Array.isArray(edition.format) ? edition.format[0] : edition.format);
  const format = toFormat(statedFormat);
  if (format) return format;
  return reject(statedFormat ? `not a print edition (${statedFormat})` : "format not stated");
}

export function editionPages(details: EditionDetails): number | Rejection {
  const pages = toPages(
    typeof details.number_of_pages === "number" ? details.number_of_pages : null,
    str(details.pagination),
  );
  if (!pages) return reject("page count not stated");
  if (pages < PAGES.min || pages > PAGES.max) return reject(`${pages} pages`);
  return pages;
}

/** `thisYear` excludes future-dated records. */
export function editionYears(
  doc: SearchDoc,
  edition: SearchEdition,
  details: EditionDetails,
  thisYear: number,
): { firstPublishedYear: number | null; publishedYear: number } | Rejection {
  const publishedYear = toYear(str(details.publish_date) ?? edition.publish_date?.[0]);
  if (!publishedYear) return reject("edition date not stated");
  const firstPublishedYear = doc.first_publish_year ?? null;
  if (publishedYear > thisYear + 1) return reject(`edition dated ${publishedYear}`);
  // One of the two dates must be wrong.
  if (firstPublishedYear && publishedYear < firstPublishedYear) {
    return reject("edition dated before the work");
  }
  return { firstPublishedYear, publishedYear };
}
