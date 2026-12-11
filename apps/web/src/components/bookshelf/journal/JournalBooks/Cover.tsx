"use client";

import type { ShelfEntry } from "@shelfwise/shared";

import { BookCover } from "@/components/shop/BookCover/BookCover";

export function Cover({ entry, sizes }: { entry: ShelfEntry; sizes: string }) {
  return (
    <span className="absolute inset-0 block transition-[translate] duration-(--motion-hover) ease-page group-focus-within/book:-translate-y-1 group-hover/book:-translate-y-1 motion-reduce:translate-none">
      {entry.book ? (
        <BookCover
          title={entry.book.title}
          authorNames={entry.book.authorNames}
          coverId={entry.book.coverId}
          imageUrl={entry.book.coverUrl}
          genreSlug={entry.book.genre.slug}
          sizes={sizes}
          fit="contain"
          className="absolute inset-0 aspect-auto h-full"
        />
      ) : (
        <BookCover
          title={entry.title}
          authorNames={entry.author}
          sizes={sizes}
          className="absolute bottom-0 left-1/2 aspect-[2/3] h-full w-auto max-w-full -translate-x-1/2"
        />
      )}
    </span>
  );
}
