import { cn } from "@/lib/utils";

interface RatingStarsProps {
  rating: number;
  count?: number;
  className?: string;
}

/** Five stars filled to the rating (to a tenth), plus the review count. */
export function RatingStars({ rating, count, className }: RatingStarsProps) {
  const percent = Math.max(0, Math.min(100, (rating / 5) * 100));
  const label =
    count === undefined
      ? `Rated ${rating.toFixed(1)} out of 5`
      : `Rated ${rating.toFixed(1)} out of 5 from ${count} ${count === 1 ? "review" : "reviews"}`;

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs text-ink-muted", className)}>
      <span role="img" aria-label={label} className="relative inline-block leading-none">
        <span aria-hidden className="tracking-[0.08em] text-line-strong">
          ★★★★★
        </span>
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 overflow-hidden tracking-[0.08em] whitespace-nowrap text-star"
          style={{ width: `${percent}%` }}
        >
          ★★★★★
        </span>
      </span>
      {count !== undefined && (
        <span aria-hidden className="tabular-nums">
          {rating.toFixed(1)} ({count})
        </span>
      )}
    </span>
  );
}
