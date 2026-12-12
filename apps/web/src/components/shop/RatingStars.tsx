"use client";

import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { INTL_LOCALE } from "@/i18n/config/config.constants";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  rating: number;
  count?: number;
  className?: string;
}

export function RatingStars({ rating, count, className }: RatingStarsProps) {
  const percent = Math.max(0, Math.min(100, (rating / 5) * 100));
  const t = useT();
  const lang = useLang();
  const value = rating.toLocaleString(INTL_LOCALE[lang], {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const label =
    count === undefined
      ? t("rating.rated", { rating: value })
      : t(count === 1 ? "rating.ratedFrom.one" : "rating.ratedFrom.other", {
          rating: value,
          count,
        });

  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center gap-x-1.5 text-xs text-ink-muted",
        className,
      )}
    >
      <span role="img" aria-label={label} className="relative inline-block leading-none">
        <span aria-hidden className="tracking-[0.08em] text-line">
          ★★★★★
        </span>
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 overflow-hidden tracking-[0.08em] whitespace-nowrap text-star/85"
          style={{ width: `${percent}%` }}
        >
          ★★★★★
        </span>
      </span>
      {count !== undefined && (
        <span aria-hidden className="tabular-nums">
          {value} · {t(count === 1 ? "rating.reviews.one" : "rating.reviews.other", { count })}
        </span>
      )}
    </span>
  );
}
