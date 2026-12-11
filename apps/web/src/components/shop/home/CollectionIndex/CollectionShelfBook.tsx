import type { ProductSummary } from "@shelfwise/shared";
import type { CSSProperties } from "react";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";

export function CollectionShelfBook({
  book,
  position,
}: {
  book: ProductSummary;
  position: number;
}) {
  return (
    <li
      data-col-cover=""
      style={{ "--k": position } as CSSProperties}
      className="grid w-[clamp(8.5rem,26vw,11rem)] shrink-0 content-end gap-3 lg:w-[min(calc(min(44dvh,22rem)/1.5),calc((100%_-_4.5rem)/4))]"
    >
      <span data-scroll="art" data-scroll-delay={160 + position * 45} className="block">
        <Link
          href={routes.book(book.slug)}
          className="group/cover block rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
        >
          <span className="block origin-bottom transition-[translate,scale,filter] duration-(--motion-standard) ease-page group-hover/cover:-translate-y-[5px] group-hover/cover:scale-[1.02] group-hover/cover:drop-shadow-[0_18px_24px_rgb(0_0_0/0.45)] group-focus-visible/cover:-translate-y-[5px] motion-reduce:scale-100!">
            <BookCover
              title={book.title}
              authorNames={book.authorNames}
              coverId={book.coverId}
              imageUrl={book.coverUrl}
              genreSlug={book.genre.slug}
              fit="contain"
              sizes="(min-width: 1024px) 220px, 30vw"
            />
          </span>
          <span className="mt-3 block text-sm leading-tight">
            <span className="line-clamp-1 font-bold underline decoration-transparent underline-offset-2 transition-[text-decoration-color] duration-(--motion-fast) group-hover/cover:decoration-current">
              {book.title}
            </span>
            <span className="line-clamp-1 text-paper/70">{book.authorNames}</span>
          </span>
        </Link>
      </span>
    </li>
  );
}
