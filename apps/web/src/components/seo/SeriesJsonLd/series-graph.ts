import type { SeriesDetail } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config/config.types";
import { routes } from "@/lib/routes";

import { at } from "../shop-terms/at";

/**
 * No author: a summary's `authorNames` mixes in translators, and a wrong author is worse
 * than none.
 */
export function seriesGraph(series: SeriesDetail, lang: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "BookSeries",
    name: series.name,
    url: at(routes.series(series.slug), lang),
    hasPart: series.volumes
      .filter((v) => v.books.length > 0)
      .map((v) => ({
        "@type": "Book",
        name: v.title,
        position: v.position,
        url: at(routes.book(v.books[0]!.slug), lang),
      })),
  };
}
