import { type AdminBook, adminBookSchema } from "@shelfwise/shared";

import { toEditionDetails } from "../../products/book-detail/edition-details.js";
import { toReadOnline } from "../../products/book-detail/read-online.js";
import type { AdminBookRow } from "./admin-book-select.js";

/** The edit form's shape: edition columns grouped, the custom cover shown with its id. */
export function toAdminBook(row: AdminBookRow): AdminBook {
  const {
    images,
    createdAt,
    updatedAt,
    readOnlineAccess,
    readOnlineUrl,
    editionFeatures,
    heightMm,
    widthMm,
    depthMm,
    weightGrams,
    readingAgeMin,
    tableOfContents,
    editorialReviews,
    ...book
  } = row;
  const cover = images[0] ?? null;
  return adminBookSchema.parse({
    ...book,
    ...toEditionDetails({
      editionFeatures,
      heightMm,
      widthMm,
      depthMm,
      weightGrams,
      readingAgeMin,
      tableOfContents,
      editorialReviews,
    }),
    coverUrl: cover?.url ?? null,
    readOnline: toReadOnline({ readOnlineAccess, readOnlineUrl }),
    customCover: cover,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  });
}
