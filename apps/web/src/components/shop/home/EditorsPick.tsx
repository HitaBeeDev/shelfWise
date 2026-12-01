import { BookCover } from "@/components/shop/BookCover";
import { PriceTag } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { Eyebrow } from "@/components/shop/Shelf";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";
import { Reveal } from "@/components/ui/Reveal";
import { Link, T } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { getBook, getCollections } from "@/lib/server-api";

/**
 * The staff collection the pick comes from, when it is showing; otherwise any staff picks.
 * The hero already shows the critics' list, so this is the booksellers' own.
 */
const PICK_COLLECTION = "staff-picks";

/**
 * ★ The booksellers' pick, as a magazine spread on deep forest green (a dark island: every
 * token flips inside it). One in-stock staff pick with a cover and the staff's own note on
 * why, which is the editorial commentary: nothing here is written for the page. With no
 * such book showing, the section is left out.
 */
export async function EditorsPick() {
  const { items } = await getCollections();
  const staff = items.filter((c) => c.kind === "STAFF_PICKS");
  const collection = staff.find((c) => c.slug === PICK_COLLECTION) ?? staff[0];
  const entry = collection?.books.find(
    ({ book, note }) => note && book.stock > 0 && (book.coverId !== null || book.coverUrl !== null),
  );
  if (!collection || !entry?.note) return null;
  const book = await getBook(entry.book.slug).catch(() => null);
  if (!book) return null;
  const authors = book.authors.filter((a) => a.role === "AUTHOR");

  return (
    <section
      data-theme="dark"
      aria-labelledby="editors-pick-title"
      className="overflow-hidden bg-paper text-ink"
    >
      <Reveal className="mx-auto grid w-full max-w-shell items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:py-28">
        {/* The cover, large and slightly turned, on a bronze field that echoes a shelf card. */}
        <div data-reveal-item className="relative lg:col-span-5">
          <div aria-hidden className="absolute inset-x-[8%] top-[10%] bottom-0 bg-surface-sunken" />
          <Link
            href={routes.book(book.slug)}
            tabIndex={-1}
            aria-hidden
            className="group relative mx-auto block w-[62%] max-w-[22rem] -rotate-2 transition-transform duration-500 ease-emphasis hover:-translate-y-2 hover:rotate-0 motion-reduce:transition-none"
          >
            <BookCover
              title={book.title}
              authorNames={book.authorNames}
              coverId={book.coverId}
              imageUrl={book.coverUrl}
              genreSlug={book.genre.slug}
              sizes="(min-width: 1024px) 352px, 62vw"
              className="shadow-[0_2px_4px_rgb(0_0_0/0.3),0_30px_60px_-20px_rgb(0_0_0/0.7)]"
            />
          </Link>
        </div>

        <div data-reveal-item className="grid content-center gap-6 lg:col-span-6 lg:col-start-7">
          <Eyebrow>
            <T k="home.pick.eyebrow" />
          </Eyebrow>
          <div className="grid gap-3">
            <h2 id="editors-pick-title" className="font-serif text-headline text-balance">
              <Link
                href={routes.book(book.slug)}
                className="rounded-xs decoration-1 underline-offset-8 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                {book.title}
              </Link>
            </h2>
            <p className="text-lg text-ink-muted">
              <T
                k="home.pick.by"
                vars={{
                  author: authors.map((a) => a.author.name).join(", ") || book.authorNames,
                }}
              />
            </p>
          </div>

          {/* The staff's note: the reason, set as a pull quote. */}
          <figure className="grid gap-2 border-l border-bronze pl-6">
            <figcaption className="text-sm text-ink-muted">
              <T k="home.pick.why" />
            </figcaption>
            <blockquote className="font-serif text-[1.375rem] leading-snug text-pretty italic sm:text-[1.625rem]">
              “{entry.note}”
            </blockquote>
          </figure>

          <p className="line-clamp-4 max-w-xl text-pretty text-ink-muted">{book.description}</p>

          <p className="text-sm text-ink-muted">
            <T k={`format.${book.format}`} />
            {" · "}
            <T k="home.pick.meta" vars={{ pages: book.pages, year: book.publishedYear }} />
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-line pt-6">
            <PriceTag cents={book.priceCents} size="lg" />
            <div className="flex items-center gap-2">
              <QuickAddButton book={book} />
              <WishlistButton book={book} />
            </div>
            <Link
              href={routes.book(book.slug)}
              className="rounded-sm text-sm font-medium text-ink underline decoration-line-strong underline-offset-[6px] hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <T k="home.pick.more" />
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
