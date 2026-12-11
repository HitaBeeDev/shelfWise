"use client";

import type { WishlistItem } from "@shelfwise/shared";

import { BookCover } from "@/components/shop/BookCover/BookCover";

export function Cover({ item, sizes }: { item: WishlistItem; sizes: string }) {
  const { book } = item;
  return (
    <span className="absolute inset-0 block transition-[translate] duration-(--motion-hover) ease-page group-focus-within/saved:-translate-y-1 group-hover/saved:-translate-y-1 motion-reduce:translate-none">
      <BookCover
        title={book.title}
        authorNames={book.authorNames}
        coverId={book.coverId}
        imageUrl={book.coverUrl}
        genreSlug={book.genre.slug}
        sizes={sizes}
        // Never `priority`: that gives a cover 3s before the typographic one replaces
        // it for good, and Open Library often needs longer for a size not yet cached.
        fit="contain"
        className="absolute inset-0 aspect-auto h-full"
      />
    </span>
  );
}
