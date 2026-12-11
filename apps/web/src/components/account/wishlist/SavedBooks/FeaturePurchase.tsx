"use client";

import type { WishlistItem } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { TaxNote } from "@/components/shop/PriceTag/TaxNote";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { cn } from "@/lib/utils";

import { Availability } from "./Availability";
import { ADD } from "./SavedBooks.constants";

export function FeaturePurchase({ book }: { book: WishlistItem["book"] }) {
  return (
    <div className="mt-auto grid gap-2 pt-5">
      {book.stock <= 3 && (
        <p className="text-xs font-medium">
          <Availability stock={book.stock} />
        </p>
      )}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <span className="text-xl leading-tight font-medium tabular-nums">
          {formatCents(book.priceCents)}
        </span>
        <TaxNote className="relative z-10 text-[0.6875rem] text-[#171714]/70" />
      </div>
      {book.stock > 0 && (
        <div className="max-w-60">
          <QuickAddButton
            book={book}
            withArrow
            spread
            className={cn(ADD, "border-[#171714] text-[#171714]")}
          />
        </div>
      )}
    </div>
  );
}
