"use client";

import type { WishlistItem } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { TaxNote } from "@/components/shop/PriceTag/TaxNote";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { cn } from "@/lib/utils";

import { Availability } from "./Availability";
import { FormatLine } from "./FormatLine";
import { ADD } from "./SavedBooks.constants";

export function CardPurchase({ item }: { item: WishlistItem }) {
  const { book } = item;
  return (
    <div className="mt-auto pt-3">
      <div className="grid gap-2 border-t border-ink/20 pt-2.5">
        <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-[0.6875rem] font-medium tracking-[0.03em] text-ink-muted uppercase">
          <span>
            <FormatLine item={item} />
          </span>
          <span className={cn(book.stock > 0 && book.stock <= 3 && "text-warning")}>
            <Availability stock={book.stock} />
          </span>
        </p>
        <div className="grid gap-1">
          <span className="text-[1.0625rem] leading-[1.3] font-medium tabular-nums">
            {formatCents(book.priceCents)}
          </span>
          <TaxNote className="relative z-10 text-[0.6875rem] leading-snug" />
        </div>
        {book.stock > 0 && <QuickAddButton book={book} withArrow spread className={ADD} />}
      </div>
    </div>
  );
}
