import type { ProductSummary } from "@shelfwise/shared";

import { formatCents } from "../PriceTag/format-cents";
import { TaxNote } from "../PriceTag/TaxNote";
import { QuickAddButton } from "../QuickAddButton";
import { StockNote } from "./StockNote";

/** Pinned to the tile's foot, so prices and buttons line up across a row. */
export function EditorialPrice({ book }: { book: ProductSummary }) {
  return (
    <div className="mt-auto pt-3">
      <div className="grid gap-2 border-t border-ink/20 pt-2.5">
        <StockNote stock={book.stock} />
        <div className="grid gap-1">
          <span className="text-[1.0625rem] leading-[1.3] font-medium tabular-nums">
            {formatCents(book.priceCents)}
          </span>
          <TaxNote className="relative z-10 text-[0.6875rem] leading-snug" />
        </div>
        <QuickAddButton
          book={book}
          withArrow
          spread
          className="relative z-10 mt-0.5 min-h-10 w-full rounded-none border border-ink bg-transparent px-3 py-1 text-center text-xs leading-tight font-medium tracking-[0.04em] whitespace-normal text-ink uppercase hover:bg-transparent hover:text-[#171714] focus-visible:outline-offset-2 focus-visible:outline-ink data-[stage=added]:text-[#171714]"
        />
      </div>
    </div>
  );
}
