"use client";

import type { BookSeries } from "@shelfwise/shared";

import { Link } from "@/i18n/client/Link";
import { useLang } from "@/i18n/client/use-lang";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { ordinal } from "@/lib/series/ordinal";
import { seriesPlace } from "@/lib/series/series-place";

import { Neighbour } from "./Neighbour";
import { link } from "./SeriesLine.constants";

/**
 * Neighbours the shop doesn't carry are skipped.
 */
export function SeriesNav({ series }: { series: BookSeries }) {
  const reading = series.readingPosition !== null;
  const hasNeighbours = series.previous || series.next || series.readBefore || series.readAfter;
  const lang = useLang();
  const t = useT();
  const rich = useRich();
  return (
    <section
      aria-labelledby="series-heading"
      className="grid gap-3 rounded-md border border-line bg-surface p-4"
    >
      <div className="grid gap-1">
        <h2 id="series-heading" className="font-serif text-xl">
          {t("series.inThis")}
        </h2>
        <p className="text-sm text-ink-muted">
          {rich(
            "series.placeOf",
            { link: <Link href={routes.series(series.slug)} className={link} /> },
            { place: seriesPlace(series, lang), name: series.name },
          )}
          {reading &&
            rich(
              "series.readNth",
              { link: <Link href={routes.series(series.slug, "reading")} className={link} /> },
              { nth: ordinal(series.readingPosition!, lang) },
            )}
          {series.volumeCount > 0 &&
            t(
              series.volumeCount === 1 ? "series.volumesInShop.one" : "series.volumesInShop.other",
              {
                count: series.volumeCount,
              },
            )}
        </p>
      </div>
      {hasNeighbours && (
        <ul className="grid gap-3 sm:grid-cols-2">
          <Neighbour label="series.before" book={series.previous} />
          <Neighbour label="series.next" book={series.next} />
          {reading && <Neighbour label="series.readBefore" book={series.readBefore} />}
          {reading && <Neighbour label="series.readAfter" book={series.readAfter} />}
        </ul>
      )}
    </section>
  );
}
