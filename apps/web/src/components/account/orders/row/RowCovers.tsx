"use client";

import type { Order } from "@shelfwise/shared";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { useT } from "@/i18n/client/use-t";

export function RowCovers({ order, count }: { order: Order | undefined; count: number }) {
  const t = useT();
  if (!order) {
    return (
      <span aria-hidden className="hidden gap-1.5 sm:flex">
        {Array.from({ length: Math.min(count, 3) }, (_, i) => (
          <span key={i} className="aspect-[2/3] w-8 bg-ink/8" />
        ))}
      </span>
    );
  }
  const shown = order.items.slice(0, 3);
  const more =
    order.items.reduce((n, i) => n + i.quantity, 0) - shown.reduce((n, i) => n + i.quantity, 0);
  return (
    <span aria-hidden className="hidden items-end gap-1.5 sm:flex">
      {shown.map((item) => (
        <span key={item.id} className="w-8">
          <BookCover
            title={item.title}
            authorNames={item.authorNames}
            coverId={item.coverId}
            sizes="32px"
            coverSize="M"
          />
        </span>
      ))}
      {more > 0 && (
        <span className="pb-0.5 text-xs text-ink-muted tabular-nums">
          {t("archive.more", { count: more })}
        </span>
      )}
    </span>
  );
}
