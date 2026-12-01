import type { ProductSummary } from "@shelfwise/shared";

import { BookCard } from "@/components/shop/BookCard";
import { BookCover } from "@/components/shop/BookCover";
import { PriceTag } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { Shelf } from "@/components/shop/Shelf";
import { Link, T } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { getBook, getBooks } from "@/lib/server-api";

/** One large arrival and this many beside it. */
const SMALL = 6;

/**
 * ★ New & noteworthy: what the shop added most recently (its own `added` sort, so it is
 * really new here), composed differently from the bestsellers: the newest book as a
 * feature with its description, six more in a tight grid beside it.
 */
export async function NewNoteworthy() {
  const { items } = await getBooks({ sort: "added", inStock: true, limit: 30 });
  const seen = new Set<string>();
  const covered = (b: ProductSummary) => b.coverId !== null || b.coverUrl !== null;
  const unique = items.filter((b) => !seen.has(b.workId) && seen.add(b.workId));
  const books = [...unique.filter(covered), ...unique.filter((b) => !covered(b))];
  const [first, ...rest] = books;
  if (!first) return null;
  const featured = await getBook(first.slug).catch(() => null);

  return (
    <Shelf
      eyebrow={<T k="home.new.eyebrow" />}
      title={<T k="home.new.heading" />}
      headingId="shelf-new"
      href={`${routes.books()}?sort=added`}
    >
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
        {/* The feature: a big cover on a warm field, the words beside it. */}
        <article className="group relative grid gap-6 sm:grid-cols-[minmax(0,15rem)_1fr] lg:col-span-6 lg:grid-cols-1 xl:grid-cols-[minmax(0,15rem)_1fr]">
          <div className="bg-bronze-soft px-[14%] pt-[12%] pb-[10%]">
            <div className="transition-transform duration-500 ease-emphasis group-hover:-translate-y-2 motion-reduce:transition-none">
              <BookCover
                title={first.title}
                authorNames={first.authorNames}
                coverId={first.coverId}
                imageUrl={first.coverUrl}
                genreSlug={first.genre.slug}
                sizes="(min-width: 1024px) 240px, 60vw"
              />
            </div>
          </div>
          <div className="grid content-end gap-3">
            <p className="text-sm text-ink-muted">
              <T k="home.new.featured" /> · {first.genre.name}
            </p>
            <h3 className="font-serif text-title text-balance">
              <Link
                href={routes.book(first.slug)}
                className="decoration-1 underline-offset-4 group-hover:underline after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-offset-4 after:focus-visible:outline-ring"
              >
                {first.title}
              </Link>
            </h3>
            <p className="text-ink-muted">{first.authorNames}</p>
            {featured && (
              <p className="line-clamp-4 text-sm text-pretty text-ink-muted">
                {featured.description}
              </p>
            )}
            <div className="mt-2 flex items-end justify-between gap-3">
              <PriceTag cents={first.priceCents} size="md" />
              <QuickAddButton book={first} className="relative z-10" />
            </div>
          </div>
        </article>

        <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:col-span-6">
          {rest.slice(0, SMALL).map((book) => (
            <li key={book.id}>
              <BookCard
                book={book}
                sizes="(min-width: 1024px) 200px, (min-width: 640px) 30vw, 44vw"
              />
            </li>
          ))}
        </ul>
      </div>
    </Shelf>
  );
}
