"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist/use-wishlist";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

export function ShelfUnsaveButton({ book, title }: { book: ProductSummary; title: string }) {
  const t = useT();
  const wishlist = useWishlist();
  return (
    <button
      type="button"
      onClick={() => wishlist.unsave(book)}
      aria-label={t("heart.remove", { title })}
      className={cn(
        "absolute top-1.5 right-1.5 grid size-7 place-items-center bg-[#f3f0e7] text-[#171714] shadow-book",
        "transition-[opacity,translate] duration-[240ms] ease-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime",
        "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/book:-translate-y-[5px] [@media(hover:hover)]:group-focus-within/book:opacity-100 [@media(hover:hover)]:group-hover/book:-translate-y-[5px] [@media(hover:hover)]:group-hover/book:opacity-100",
      )}
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
        <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
      </svg>
    </button>
  );
}
