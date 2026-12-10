import { awardsSchema, type BookDetail, bookDetailSchema } from "@shelfwise/shared";

import { bookSeriesInfo } from "../series/book-series-line.js";
import type { BookDetailRow } from "./book-detail-select.js";
import { toEditionDetails } from "./edition-details.js";
import { toReadOnline } from "./read-online.js";

/** The detail page's shape: edition columns grouped, the work's awards on the book. */
export function toBookDetail(row: BookDetailRow): BookDetail {
  const {
    images,
    work,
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
  const { editions, awards, series, ...workFields } = work;
  const parsedAwards = awardsSchema.safeParse(awards);
  return bookDetailSchema.parse({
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
    coverUrl: images[0]?.url ?? null,
    readOnline: toReadOnline({ readOnlineAccess, readOnlineUrl }),
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    work: workFields,
    awards: parsedAwards.success ? parsedAwards.data : [],
    otherEditions: editions.filter((edition) => edition.id !== book.id),
    series: series
      ? bookSeriesInfo(
          series,
          work.id,
          book.language,
          series.works.map((w) => ({
            workId: w.id,
            title: w.title,
            position: w.seriesPosition,
            readingPosition: w.seriesReadingPosition,
            covers: w.seriesCovers,
            editions: w.editions,
          })),
        )
      : null,
  });
}
