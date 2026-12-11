"use client";

import type { ShelfEntry } from "@shelfwise/shared";

import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";
import { readingHistory } from "@/lib/bookshelf/reading-history";
import { cn } from "@/lib/utils";

/**
 */
export function History({ entries }: { entries: ShelfEntry[] }) {
  const years = readingHistory(entries);
  const t = useT();
  const format = useFormat();
  if (years.length === 0) {
    return (
      <p className="max-w-xl border-l-2 border-vermilion py-1 pl-4 font-editorial text-lg leading-snug text-ink-muted italic">
        {t("shelfView.historyEmpty")}
      </p>
    );
  }
  return (
    <div className="grid gap-8">
      {years.map(({ year, entries: list }) => (
        <section
          key={year ?? "undated"}
          aria-labelledby={`history-${year ?? "undated"}`}
          className="grid gap-x-10 gap-y-3 border-t border-ink pt-3 md:grid-cols-[10rem_minmax(0,1fr)]"
        >
          <h2 id={`history-${year ?? "undated"}`} className="grid content-start gap-1">
            <span className="text-[clamp(2rem,1.6rem+1.2vw,2.75rem)] leading-none font-normal tracking-[-0.04em] tabular-nums">
              {year ?? t("shelfView.noDate")}
            </span>
            <span className="text-sm text-ink-muted">
              {t(list.length === 1 ? "shelfView.books.one" : "shelfView.books.other", {
                count: list.length,
              }).replace(/^·\s*/, "")}
            </span>
          </h2>
          <ol className="grid">
            {list.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 border-b border-line py-2.5 text-sm last:border-b-0"
              >
                <span className="min-w-0">
                  <span className="font-editorial text-lg text-ink italic">{e.title}</span>{" "}
                  <span className="text-ink-muted">· {e.author}</span>
                </span>
                <span
                  className={cn("flex items-baseline gap-3 text-xs text-ink-muted tabular-nums")}
                >
                  {e.rating !== null && (
                    <span
                      aria-label={t("entry.myRating", { rating: e.rating })}
                      className="text-ink"
                    >
                      <span aria-hidden>{"★".repeat(e.rating)}</span>
                    </span>
                  )}
                  {e.finishedOn && format.date(`${e.finishedOn}T12:00:00Z`)}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
