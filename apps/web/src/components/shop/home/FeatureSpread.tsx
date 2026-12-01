import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { Link, T } from "@/i18n/client";
import { routes } from "@/lib/routes";

import { loadFeature } from "./home-data";
import { ArrowLink } from "./SectionHead";

/**
 * ★ The feature: the book club's current pick on electric cobalt, full width. A huge
 * outlined section number behind, the collection's own line as the headline, the book's
 * title in italic serif, the staff's note as the commentary, price and Add to bag; the
 * cover is large, upright and revealed by a directional mask as it scrolls in. White on
 * cobalt is 8.4:1; the light controls use the dark-island tokens (lime focus ring).
 */
export async function FeatureSpread() {
  const feature = await loadFeature();
  if (!feature) return null;
  const { collection, pick } = feature;
  const { book } = pick;

  return (
    <section
      aria-labelledby="feature-title"
      data-theme="dark"
      className="relative overflow-hidden bg-cobalt text-white"
    >
      {/* The section number, outlined, as a graphic: it sits behind and never carries meaning. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-[0.18em] -right-[0.04em] text-[clamp(12rem,6rem+22vw,30rem)] leading-none font-black tracking-[-0.06em] text-transparent select-none [-webkit-text-stroke:2px_rgb(255_255_255/0.22)]"
      >
        03
      </span>

      <div className="relative mx-auto grid w-full max-w-shell gap-12 px-6 py-20 md:px-12 lg:grid-cols-12 lg:gap-5 lg:py-28 xl:px-16">
        <div className="grid content-between gap-10 lg:col-span-7">
          <div className="grid gap-6">
            <p className="flex items-center gap-3 text-sm font-semibold uppercase">
              <span aria-hidden className="size-2.5 bg-lime" />
              <T k="collection.kind.BOOK_CLUB" />
            </p>
            {collection.description && (
              <p
                data-scroll="line"
                className="max-w-3xl overflow-hidden text-[clamp(2rem,1rem+3vw,4rem)] leading-[0.92] font-black tracking-[-0.035em] text-balance uppercase"
              >
                <span className="block">{collection.description}</span>
              </p>
            )}
          </div>

          <div className="grid max-w-xl gap-5">
            <h2
              id="feature-title"
              className="font-editorial text-[clamp(2.25rem,1.5rem+2vw,3.5rem)] leading-[0.95] italic"
            >
              <Link
                href={routes.book(book.slug)}
                className="rounded-xs decoration-2 underline-offset-[0.12em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
              >
                {book.title}
              </Link>
            </h2>
            <p className="font-semibold">{book.authorNames}</p>
            <blockquote className="border-l-2 border-lime pl-5 text-lg leading-snug text-pretty">
              {pick.note}
            </blockquote>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4 pt-2">
              <span className="text-2xl font-bold tabular-nums">
                {formatCents(book.priceCents)}
              </span>
              <QuickAddButton book={book} />
              <ArrowLink href={routes.collection(collection.slug)}>
                <T k="home.feature.all" vars={{ count: collection.books.length }} />
              </ArrowLink>
            </div>
          </div>
        </div>

        <div className="flex items-end justify-center lg:col-span-4 lg:col-start-9">
          <Link
            href={routes.book(book.slug)}
            tabIndex={-1}
            aria-hidden
            data-scroll="wipe"
            className="block w-[70%] max-w-[22rem] lg:w-full"
          >
            <BookCover
              title={book.title}
              authorNames={book.authorNames}
              coverId={book.coverId}
              imageUrl={book.coverUrl}
              genreSlug={book.genre.slug}
              sizes="(min-width: 1024px) 352px, 70vw"
              className="shadow-[0_2px_4px_rgb(0_0_0/0.3),0_40px_80px_-30px_rgb(0_0_0/0.6)]"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
