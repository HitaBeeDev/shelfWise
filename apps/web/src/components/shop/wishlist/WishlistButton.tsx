"use client";

import type { ProductSummary } from "@shelfwise/shared";
import { useState } from "react";

import { useLocalizedRouter, useShopPathname, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { useWishlist } from "./use-wishlist";

/**
 * ★ The quick "add to wishlist" heart (CHECKLIST 25.3, needs the 25.6 core). A toggle
 * (`aria-pressed`): filled when the book is on the list. Signed out, it goes to sign in
 * and back to this page. Sits above the card's full-size link, like the cart button.
 *
 * On every BookCard, so it reads the query string at click time rather than through
 * `useSearchParams` (which would need a Suspense boundary around each cached card).
 */
export function WishlistButton({ book, className }: { book: ProductSummary; className?: string }) {
  const wishlist = useWishlist();
  const router = useLocalizedRouter();
  const pathname = useShopPathname();
  const on = wishlist.signedIn && wishlist.has(book.id);
  const t = useT();
  // Only a click animates the heart: on page load it simply shows its state.
  const [clicked, setClicked] = useState(false);

  const onClick = () => {
    if (!wishlist.signedIn) {
      router.push(routes.signIn(`${pathname}${window.location.search}`));
      return;
    }
    setClicked(true);
    wishlist.toggle(book);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={wishlist.signedIn ? on : undefined}
      aria-label={
        wishlist.signedIn
          ? t(on ? "heart.remove" : "heart.add", { title: book.title })
          : t("heart.signIn", { title: book.title })
      }
      title={t(on ? "heart.on" : "heart.addShort")}
      className={cn(
        "grid size-9 place-items-center rounded-full bg-surface/90 text-ink shadow-sm backdrop-blur-sm",
        "transition-[color,transform] duration-150 hover:scale-105 hover:text-accent active:scale-95",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "motion-reduce:transition-none motion-reduce:hover:scale-100",
        on && "text-accent",
        className,
      )}
    >
      <svg
        key={on ? "on" : "off"}
        aria-hidden
        viewBox="0 0 24 24"
        className={cn(
          "size-5",
          clicked &&
            on &&
            "transition-[scale] duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none starting:scale-50",
        )}
      >
        <path
          d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"
          fill={on ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
