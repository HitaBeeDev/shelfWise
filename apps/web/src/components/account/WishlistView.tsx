"use client";

import Link from "next/link";

import { BookCard } from "@/components/shop/BookCard";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";

const GRID = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 xl:grid-cols-4";
const added = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/**
 * ★ Account → Wishlist (CHECKLIST 25.6, core): the books, newest first, at today's price
 * and stock (a sold-out one says so on its button). The heart takes a book off at once.
 */
export function WishlistView() {
  const { list } = useWishlist();

  if (list.isPending) return <BookGridSkeleton count={4} className={GRID} />;
  if (list.isError) {
    return (
      <ErrorState
        error={list.error}
        title="Couldn't load your wishlist"
        onRetry={() => void list.refetch()}
      />
    );
  }
  const items = list.data.items;
  if (items.length === 0) {
    return (
      <EmptyState
        title="Your wishlist is empty"
        description="Tap the heart on a search result to keep a book here for later."
        action={
          <Link href="/search" className={buttonClasses({ variant: "secondary" })}>
            Find books
          </Link>
        }
      />
    );
  }
  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {items.length} {items.length === 1 ? "book" : "books"}
      </p>
      <ul className={GRID}>
        {items.map(({ book, addedAt }) => (
          <li key={book.id}>
            <BookCard book={book} coverAction={<WishlistButton book={book} />}>
              <p className="text-xs text-ink-muted">Added {added.format(new Date(addedAt))}</p>
            </BookCard>
          </li>
        ))}
      </ul>
    </div>
  );
}
