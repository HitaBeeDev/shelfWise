"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist/use-wishlist";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

export function FeatureSaveButton({ book }: { book: ProductSummary }) {
  const t = useT();
  const wishlist = useWishlist();
  const saved = wishlist.has(book.id);
  return (
    <button
      type="button"
      onClick={() => wishlist.toggle(book)}
      aria-pressed={saved}
      aria-label={t(saved ? "heart.remove" : "heart.add", { title: book.title })}
      className={cn(
        "inline-flex h-10 items-center gap-2 border-2 border-[#171714] px-3 text-xs font-bold uppercase transition-[background-color,color] duration-(--motion-fast) ease-page",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714]",
        saved ? "bg-[#171714] text-[#f3f0e7]" : "hover:bg-[#171714]/10",
      )}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-4">
        <path
          d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"
          fill="currentColor"
          fillOpacity={saved ? 1 : 0}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          className="transition-[fill-opacity] duration-(--motion-hover) ease-page"
        />
      </svg>
      {t(saved ? "edition.discovery.saved" : "edition.discovery.save")}
    </button>
  );
}
