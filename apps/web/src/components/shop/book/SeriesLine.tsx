import type { BookSeries, SeriesNeighbour } from "@shelfwise/shared";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { ordinal, seriesPlace } from "@/lib/series";

const link =
  "underline decoration-line-strong underline-offset-2 hover:text-ink hover:decoration-current";

/** Above the title: "The Hunger Games · Volume 1", the series name linking to its page. */
export function SeriesEyebrow({ series }: { series: BookSeries }) {
  return (
    <p className="text-sm text-ink-muted">
      <Link href={routes.series(series.slug)} className={`font-medium text-accent ${link}`}>
        {series.name}
      </Link>{" "}
      · {series.kind === "companion" ? "A companion book" : seriesPlace(series)}
    </p>
  );
}

function Neighbour({ label, book }: { label: string; book: SeriesNeighbour | null }) {
  if (!book) return null;
  return (
    <li className="grid gap-0.5">
      <span className="text-xs font-semibold tracking-wider text-ink-muted uppercase">{label}</span>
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
  return (
    <section
      aria-labelledby="series-heading"
      className="grid gap-3 rounded-md border border-line bg-surface p-4"
    >
      <div className="grid gap-1">
        <h2 id="series-heading" className="font-serif text-xl">
          In this series
        </h2>
        <p className="text-sm text-ink-muted">
          {seriesPlace(series)} of{" "}
          <Link href={routes.series(series.slug)} className={link}>
            {series.name}
          </Link>
          {reading && (
            <>
              {" "}
              · read {ordinal(series.readingPosition!)} in{" "}
              <Link href={routes.series(series.slug, "reading")} className={link}>
                reading order
              </Link>
            </>
          )}
          {series.volumeCount > 0 &&
            ` · ${series.volumeCount} ${series.volumeCount === 1 ? "volume" : "volumes"} in the shop`}
        </p>
      </div>
      {hasNeighbours && (
        <ul className="grid gap-3 sm:grid-cols-2">
          <Neighbour label="Before" book={series.previous} />
          <Neighbour label="Next" book={series.next} />
          {reading && <Neighbour label="Read before" book={series.readBefore} />}
          {reading && <Neighbour label="Read next" book={series.readAfter} />}
        </ul>
      )}
    </section>
  );
}
