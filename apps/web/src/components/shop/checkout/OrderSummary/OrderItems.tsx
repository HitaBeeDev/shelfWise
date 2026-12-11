"use client";

import { type CartItem } from "@shelfwise/shared";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { GiftNote } from "@/components/shop/gift/GiftNote/GiftNote";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useT } from "@/i18n/client/use-t";

export function OrderItems({ items }: { items: CartItem[] }) {
  const t = useT();
  return (
    <ul className="grid">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-start gap-3 border-b border-line py-3 first:pt-0 last:border-0"
        >
          <div className="w-10 shrink-0">
            <BookCover
              title={item.product.title}
              authorNames={item.product.authorNames}
              coverId={item.product.coverId}
              imageUrl={item.product.coverUrl}
              genreSlug={item.product.genre.slug}
              sizes="40px"
              coverSize="M"
            />
          </div>
          <span className="grid min-w-0 flex-1 gap-0.5 text-sm">
            <span className="line-clamp-2 text-ink">{item.product.title}</span>
            <span className="text-xs text-ink-muted">
              {t(`format.${item.product.format}.label`)}
              {" · "}
              {t("orderSummary.qty", { count: item.quantity })}
            </span>
            <GiftNote gift={item.gift} className="mt-1" />
          </span>
          <span className="text-sm tabular-nums">{formatCents(item.lineTotalCents)}</span>
        </li>
      ))}
    </ul>
  );
}
