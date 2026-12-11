"use client";

import { useT } from "@/i18n/client/use-t";

export function Stars({ rating }: { rating: number }) {
  const t = useT();
  return (
    <span className="text-sm tracking-[0.08em]" aria-label={t("entry.myRating", { rating })}>
      <span aria-hidden>{"★".repeat(rating)}</span>
      <span aria-hidden className="opacity-30">
        {"★".repeat(5 - rating)}
      </span>
    </span>
  );
}
