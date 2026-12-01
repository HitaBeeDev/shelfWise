import type { Collection, ProductSummary } from "@shelfwise/shared";

import { BookCover } from "@/components/shop/BookCover";
import { shelfBooks } from "@/components/shop/collections/collection-labels";
import { formatCents } from "@/components/shop/PriceTag";
import { Link, T } from "@/i18n/client";
import { routes } from "@/lib/routes";

import { loadCollections } from "./home-data";
import { ArrowLink, SectionHead } from "./SectionHead";

const pad = (n: number) => String(n).padStart(2, "0");

const covered = (b: ProductSummary) => b.coverId !== null || b.coverUrl !== null;

function books(c: Collection, n: number) {
  return shelfBooks(c.books, 20)
    .map((b) => b.book)
    .filter(covered)
    .slice(0, n);
}

function Cover({ book, sizes }: { book: ProductSummary; sizes: string }) {
  return (
    <Link
      href={routes.book(book.slug)}
      className="group/cover block rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
    >
      <span data-scroll="clip" className="block overflow-hidden">
        <span className="block transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cover:scale-[1.03] motion-reduce:transition-none">
          <BookCover
            title={book.title}
            authorNames={book.authorNames}
            coverId={book.coverId}
            imageUrl={book.coverUrl}
            genreSlug={book.genre.slug}
            sizes={sizes}
          />
        </span>
      </span>
      <span className="sr-only">{`${book.title}, ${book.authorNames}`}</span>
    </Link>
  );
}

/** Spread 1, a poster on rich black: a giant italic title, the covers in a row below. */
function Poster({ c, n }: { c: Collection; n: number }) {
  return (
    <article data-theme="dark" className="bg-paper text-ink">
      <div className="mx-auto grid w-full max-w-shell gap-12 px-6 py-16 md:px-12 lg:py-24 xl:px-16">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-5">
          <p className="text-[clamp(4rem,2rem+6vw,8rem)] leading-[0.8] font-black tracking-[-0.06em] text-lime tabular-nums lg:col-span-2">
            {pad(n)}
          </p>
          <h3 className="font-editorial text-[clamp(3rem,1.5rem+5vw,7rem)] leading-[0.88] tracking-[-0.02em] italic lg:col-span-7">
            {c.title}
          </h3>
          <div className="grid gap-4 lg:col-span-3">
            {c.description && <p className="text-pretty text-ink-muted">{c.description}</p>}
            <ArrowLink href={routes.collection(c.slug)}>
              <T k="home.collections.open" vars={{ count: c.books.length }} />
            </ArrowLink>
          </div>
        </div>
        <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5">
          {books(c, 5).map((b) => (
            <li key={b.id}>
              <Cover book={b} sizes="(min-width: 640px) 18vw, 30vw" />
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

/** Spread 2, split on lime: one large cover, the title heavy, the contents as a numbered list. */
function Split({ c, n }: { c: Collection; n: number }) {
  const list = books(c, 6);
  const [lead, ...others] = list;
  if (!lead) return null;
  return (
    <article className="bg-lime text-ink">
      <div className="mx-auto grid w-full max-w-shell gap-12 px-6 py-16 md:px-12 lg:grid-cols-12 lg:gap-5 lg:py-24 xl:px-16">
        <div className="lg:col-span-4">
          <Cover book={lead} sizes="(min-width: 1024px) 400px, 80vw" />
        </div>
        <div className="grid content-between gap-10 lg:col-span-7 lg:col-start-6">
          <div className="grid gap-5">
            <p className="text-sm font-semibold uppercase tabular-nums">
              Nº {pad(n)} — <T k={`collection.kind.${c.kind}`} />
            </p>
            <h3 className="text-[clamp(2.5rem,1rem+4vw,5rem)] leading-[0.88] font-black tracking-[-0.045em] uppercase">
              {c.title}
            </h3>
            {c.description && (
              <p className="max-w-lg font-editorial text-[1.5rem] leading-snug italic">
                {c.description}
              </p>
            )}
          </div>
          <ol className="grid border-t-2 border-ink">
            {[lead, ...others].map((b, i) => (
              <li key={b.id} className="border-b border-ink/30">
                <Link
                  href={routes.book(b.slug)}
                  className="group/row grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="text-sm font-semibold tabular-nums">{pad(i + 1)}</span>
                  <span className="min-w-0 truncate">
                    <span className="font-bold group-hover/row:underline">{b.title}</span>
                    <span> — {b.authorNames}</span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatCents(b.priceCents)}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <ArrowLink href={routes.collection(c.slug)}>
            <T k="home.collections.open" vars={{ count: c.books.length }} />
          </ArrowLink>
        </div>
      </div>
    </article>
  );
}

/** Spread 3, an index on paper: the title set vertically along the edge, a captioned grid. */
function Index({ c, n }: { c: Collection; n: number }) {
  return (
    <article className="bg-paper text-ink">
      <div className="mx-auto grid w-full max-w-shell gap-10 px-6 py-16 md:px-12 lg:grid-cols-12 lg:gap-5 lg:py-24 xl:px-16">
        <div className="flex gap-6 lg:col-span-3">
          <h3 className="text-[clamp(2.5rem,1rem+3.5vw,4.5rem)] leading-[0.9] font-black tracking-[-0.045em] uppercase lg:rotate-180 lg:[writing-mode:vertical-rl]">
            {c.title}
          </h3>
          <div className="grid content-end gap-4">
            <p className="text-[3.5rem] leading-none font-black tracking-[-0.06em] text-vermilion tabular-nums">
              {pad(n)}
            </p>
            {c.description && <p className="text-pretty">{c.description}</p>}
            <ArrowLink href={routes.collection(c.slug)}>
              <T k="home.collections.open" vars={{ count: c.books.length }} />
            </ArrowLink>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-4 lg:col-span-9">
          {books(c, 4).map((b) => (
            <li key={b.id} className="grid content-start gap-3">
              <Cover book={b} sizes="(min-width: 1024px) 240px, 44vw" />
              <p className="border-t-2 border-ink pt-2 text-sm">
                <span className="font-bold">{b.title}</span>
                <br />
                {b.authorNames}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

const LAYOUTS = [Poster, Split, Index] as const;

/**
 * ★ The collections as magazine spreads, each its own layout and colour: a poster on
 * black, a split spread on lime, an index on paper. In the shop's order; a fourth reuses
 * the poster.
 */
export async function CollectionSpreads() {
  const collections = (await loadCollections()).slice(0, 3);
  if (collections.length === 0) return null;
  return (
    <section aria-labelledby="collections-title">
      <div className="mx-auto w-full max-w-shell px-6 pt-20 pb-12 md:px-12 lg:pt-28 xl:px-16">
        <SectionHead
          id="collections-title"
          number="05"
          line1={<T k="home.collections.line1" />}
          line2={<T k="home.collections.line2" />}
          note={<T k="home.collections.note" />}
        />
      </div>
      {collections.map((c, i) => {
        const Layout = LAYOUTS[i % LAYOUTS.length]!;
        return <Layout key={c.slug} c={c} n={i + 1} />;
      })}
    </section>
  );
}
