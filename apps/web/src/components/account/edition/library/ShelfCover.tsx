import { BookCover } from "@/components/shop/BookCover/BookCover";
import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";

import type { ShelfBook } from "../data/shelf-book.types";

export function ShelfCover({ book: b }: { book: ShelfBook }) {
  if (!b.book)
    return (
      <div className="transition-[translate] duration-[240ms] ease-page group-hover/book:-translate-y-[5px] motion-reduce:translate-y-0!">
        <BookCover title={b.title} authorNames={b.authorNames} sizes="124px" />
      </div>
    );
  return (
    <Link
      href={routes.book(b.book.slug)}
      className="block transition-[translate] duration-[240ms] ease-page group-focus-within/book:-translate-y-[5px] group-hover/book:-translate-y-[5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f0e7] motion-reduce:translate-y-0!"
    >
      <span className="sr-only">
        {b.title}, {b.authorNames}
      </span>
      <BookCover
        title={b.title}
        authorNames={b.authorNames}
        coverId={b.book.coverId}
        imageUrl={b.book.coverUrl}
        genreSlug={b.book.genre.slug}
        sizes="124px"
        coverSize="M"
      />
    </Link>
  );
}
