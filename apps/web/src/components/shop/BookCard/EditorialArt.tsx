import type { ProductSummary } from "@shelfwise/shared";

import { BookCover } from "../BookCover/BookCover";
import { WishlistButton } from "../wishlist/WishlistButton";

export function EditorialArt({
  book,
  sizes,
  priority,
}: {
  book: ProductSummary;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <div className="relative aspect-[5/6] bg-(--soft) transition-[background-color] duration-(--motion-standard) ease-page group-focus-within/tile:bg-[color-mix(in_srgb,var(--soft),var(--deep)_12%)] group-hover/tile:bg-[color-mix(in_srgb,var(--soft),var(--deep)_12%)] [@media(max-height:820px)]:aspect-square">
      <div data-tile-art="" className="absolute inset-x-[9%] top-[6%] bottom-[5%]">
        <span className="absolute inset-0 block origin-bottom transition-[translate,scale] duration-[240ms] ease-page group-focus-within/tile:-translate-y-[5px] group-focus-within/tile:scale-[1.025] group-hover/tile:-translate-y-[5px] group-hover/tile:scale-[1.025] motion-reduce:scale-100!">
          <BookCover
            title={book.title}
            authorNames={book.authorNames}
            coverId={book.coverId}
            imageUrl={book.coverUrl}
            genreSlug={book.genre.slug}
            sizes={sizes}
            priority={priority}
            fit="contain"
            className="absolute inset-0 aspect-auto h-full"
          />
        </span>
      </div>
      <div className="absolute top-2 right-2 z-10">
        <WishlistButton
          book={book}
          className="size-8 rounded-none border border-[#171714] bg-[#f3f0e7] text-[#171714] shadow-none backdrop-blur-none transition-[background-color] duration-(--motion-fast) ease-page hover:scale-100 hover:bg-[#e6e1d4] hover:text-[#171714] focus-visible:outline-offset-2 focus-visible:outline-[#171714] [&_svg]:size-4 [&_svg]:transition-[scale] [&_svg]:duration-(--motion-fast) hover:[&_svg]:scale-[1.06]"
        />
      </div>
    </div>
  );
}
