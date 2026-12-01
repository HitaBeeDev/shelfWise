import type { SeriesDetail } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config";
import { routes } from "@/lib/routes";

import { JsonLd } from "./JsonLd";
import { at } from "./shop-terms";

/**
 * ★ A series page as schema.org `BookSeries` (CHECKLIST: SEO): its name and the volumes
 * the shop carries as `hasPart`, each a `Book` with its number (`position`) and its first
 * edition here (in stock first) as the URL. No author: a summary's `authorNames` mixes
 * in translators, and a wrong author is worse than none. Pure, for tests.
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

export function SeriesJsonLd({ series, lang }: { series: SeriesDetail; lang: Locale }) {
  return <JsonLd data={seriesGraph(series, lang)} />;
}
