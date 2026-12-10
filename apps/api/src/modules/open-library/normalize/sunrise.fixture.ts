import { normalizeResult } from "../normalize.js";
import type { EditionDetails, SearchDoc } from "./open-library-records.js";

/** "Sunrise on the Reaping" in German, as Open Library returned it on 2026-12-03. */
export const doc: SearchDoc = {
  key: "/works/OL40232613W",
  title: "Sunrise on the Reaping",
  author_name: ["Suzanne Collins"],
  author_key: ["OL1394359A"],
  first_publish_year: 2025,
  subject: ["Dystopias", "Fiction", "Survival"],
  readinglog_count: 1203,
  editions: {
    docs: [
      {
        key: "/books/OL57655467M",
        title: "Der Tag bricht an",
        isbn: ["3751207163", "9783751207164"],
        language: ["ger"],
        publisher: ["Oetinger"],
        publish_date: ["2025-03-18"],
        cover_i: 15142170,
      },
    ],
  },
};
export const details: EditionDetails = {
  title: "Der Tag bricht an",
  physical_format: "Hardcover",
  number_of_pages: 464,
  publish_date: "2025-03-18",
  publishers: ["Oetinger"],
  languages: [{ key: "/languages/ger" }],
  covers: [15142170],
};
export const options = { language: "de" as const, genre: null, thisYear: 2026 };

/** Why a record is rejected, or null when it is kept. */
export const reason = (d: SearchDoc, e: EditionDetails | undefined) => {
  const result = normalizeResult(d, e, options);
  return result.ok ? null : result.reason;
};
export const withEdition = (
  patch: Partial<NonNullable<NonNullable<SearchDoc["editions"]>["docs"]>[number]>,
) => ({
  ...doc,
  editions: { docs: [{ ...doc.editions!.docs![0]!, ...patch }] },
});
