import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";

import type { Entry } from "./BookGallery.types";
import { Item } from "./Item";

/** Price and wishlist, then the full-width button (its words always have room, DE included). */
export function PanelBuy({ book }: { book: Entry["book"] }) {
  return (
    <div className="grid gap-2.5 border-t border-current pt-3.5">
      <Item k={3} className="flex items-center justify-between gap-2 sm:gap-3">
        <span className="text-[1.375rem] leading-none font-black tracking-[-0.02em] tabular-nums max-[22.5rem]:text-lg">
          {formatCents(book.priceCents)}
        </span>
        <WishlistButton
          book={book}
          className="size-10 shrink-0 rounded-none border-2 border-current bg-transparent text-current shadow-none backdrop-blur-none hover:scale-100 hover:bg-paper/10 hover:text-current focus-visible:outline-current"
        />
      </Item>
      <Item k={4}>
        <QuickAddButton
          book={book}
          withArrow
          className="h-11 w-full rounded-none border-2 border-lime bg-lime px-3 text-center text-[0.8125rem] leading-tight font-bold tracking-[0.02em] whitespace-normal text-ink uppercase hover:border-[color-mix(in_srgb,var(--color-lime),black_8%)] hover:bg-[color-mix(in_srgb,var(--color-lime),black_8%)] focus-visible:outline-current max-[22.5rem]:px-2 lg:whitespace-nowrap"
        />
      </Item>
    </div>
  );
}
