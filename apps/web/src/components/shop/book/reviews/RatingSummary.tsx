"use client";

import type { EndpointResponse } from "@shelfwise/shared";

import { RatingStars } from "@/components/shop/RatingStars";
import { useT } from "@/i18n/client/use-t";

type Summary = EndpointResponse<"books.reviews">["summary"];

export function RatingSummary({ summary }: { summary: Summary }) {
  const t = useT();
  return (
    <div className="grid gap-3">
      <p className="flex items-baseline gap-2">
        <span className="font-serif text-5xl">{summary.ratingAvg.toFixed(1)}</span>
        <span className="text-sm text-ink-muted">{t("reviews.outOf5")}</span>
      </p>
      <RatingStars rating={summary.ratingAvg} count={summary.ratingCount} />
      <ul className="grid gap-1.5" aria-label={t("reviews.byStars")}>
        {[5, 4, 3, 2, 1].map((stars) => {
          const n = summary.distribution[stars - 1] ?? 0;
          const pct = summary.ratingCount ? Math.round((n / summary.ratingCount) * 100) : 0;
          return (
            <li
              key={stars}
              className="grid grid-cols-[2.5rem_1fr_2rem] items-center gap-2 text-xs text-ink-muted"
            >
              <span>{stars} ★</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-surface-sunken">
                <span className="block h-full rounded-full bg-star" style={{ width: `${pct}%` }} />
              </span>
              <span className="text-right tabular-nums">
                {n}
                <span className="sr-only">{t("reviews.withStars", { stars })}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
