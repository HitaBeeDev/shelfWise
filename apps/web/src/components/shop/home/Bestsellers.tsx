import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { RatingStars } from "@/components/shop/RatingStars";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";
import { Link, T } from "@/i18n/client";
import { routes } from "@/lib/routes";

import { loadBestsellers } from "./home-data";
import { SectionHead } from "./SectionHead";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * ★ "What everyone is reading": the bestsellers (copies sold over the last 90 days),
 * ranked with oversized vermilion numerals set above each cover, never over it. The
 * covers lead; title, author and price stay legible below; format and rating rise in on
 * hover or focus. Add to bag and the wishlist are always there.
 */
export async function Bestsellers() {
  const books = await loadBestsellers(10);
  if (books.length === 0) return null;

  return (
    <section aria-labelledby="bestsellers-title" className="grid gap-12">
      <SectionHead
        id="bestsellers-title"
        number="02"
        line1={<T k="home.best.line1" />}
        line2={<T k="home.best.line2" />}
        note={<T k="home.best.note" />}
        href={`${routes.books()}?sort=bestselling`}
        linkLabel={<T k="home.best.all" />}
      />
      <ol className="grid grid-cols-2 gap-x-5 gap-y-14 sm:grid-cols-3 lg:grid-cols-5">
        {books.map((book, i) => (
          <li key={book.id} className="group/best relative grid content-start gap-3">
            <span
              aria-hidden
              className="text-[4.5rem] leading-[0.8] font-black tracking-[-0.06em] text-vermilion tabular-nums"
            >
              {pad(i + 1)}
            </span>
            <span className="sr-only">
              <T k="home.trending.rank" vars={{ n: i + 1 }} />
            </span>
            <div data-scroll="clip" className="relative">
              <Link
                href={routes.book(book.slug)}
                className="block overflow-hidden rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <span className="block transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/best:scale-[1.03] motion-reduce:transition-none">
                  <BookCover
                    title={book.title}
                    authorNames={book.authorNames}
                    coverId={book.coverId}
                    imageUrl={book.coverUrl}
                    genreSlug={book.genre.slug}
                    sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 44vw"
                  />
                </span>
                <span className="sr-only">{`${book.title}, ${book.authorNames}`}</span>
              </Link>
              <div className="absolute top-2 right-2">
                <WishlistButton book={book} />
              </div>
            </div>
            <div className="grid gap-0.5 border-t-2 border-ink pt-3">
              <p
                aria-hidden
                className="line-clamp-2 text-[1.0625rem] leading-tight font-bold tracking-[-0.01em]"
              >
                {book.title}
              </p>
              <p aria-hidden className="line-clamp-1 text-sm text-ink-muted">
                {book.authorNames}
              </p>
              {/* Secondary details: rise in on hover or focus, space kept so nothing jumps. */}
              <div className="flex min-h-5 translate-y-1 items-center gap-2 text-xs text-ink-muted opacity-0 transition-[opacity,translate] duration-300 group-focus-within/best:translate-y-0 group-focus-within/best:opacity-100 group-hover/best:translate-y-0 group-hover/best:opacity-100 motion-reduce:transition-none pointer-coarse:opacity-100">
                <T k={`format.${book.format}`} />
                {book.ratingCount > 0 && (
                  <RatingStars rating={book.ratingAvg} count={book.ratingCount} />
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold tabular-nums">{formatCents(book.priceCents)}</span>
                <QuickAddButton book={book} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
