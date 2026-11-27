"use client";

import type { BookSeries, SeriesNeighbour } from "@shelfwise/shared";

import { Link, useLang, useRich, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { ordinal, seriesPlace } from "@/lib/series";

const link =
  "underline decoration-line-strong underline-offset-2 hover:text-ink hover:decoration-current";

/** Above the title: "The Hunger Games · Volume 1", the series name linking to its page. */
export function SeriesEyebrow({ series }: { series: BookSeries }) {
  const lang = useLang();
  const t = useT();
  return (
    <p className="text-sm text-ink-muted">
      <Link href={routes.series(series.slug)} className={`font-medium text-accent ${link}`}>
        {series.name}
      </Link>{" "}
      · {series.kind === "companion" ? t("series.companion") : seriesPlace(series, lang)}
    </p>
  );
}

function Neighbour({ label, book }: { label: MessageKey; book: SeriesNeighbour | null }) {
  const t = useT();
  if (!book) return null;
  return (
    <li className="grid gap-0.5">
      <span className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
        {t(label)}
      </span>
      <Link href={routes.book(book.slug)} className={`text-sm text-ink ${link}`}>
        {book.position}. {book.title}
      </Link>
    </li>
  );
}

/**
 * ★ "In this series" on the book page (CHECKLIST 25.5): the volumes before and after in
 * publication order and, where the story runs differently, in reading order, with links
 * to the whole series in either order. Neighbours the shop doesn't carry are skipped.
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
