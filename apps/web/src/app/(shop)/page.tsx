import { COLLECTION_SHELF_SIZE, type CollectionKind } from "@shelfwise/shared";
import Link from "next/link";
import { Suspense } from "react";

import { BookGrid, BookGridSkeleton } from "@/components/shop/BookGrid";
import { COLLECTION_KIND_LABEL, shelfBooks } from "@/components/shop/collections/collection-labels";
import { ExamplePrompts } from "@/components/shop/ExamplePrompts";
import { GenreTiles, GenreTilesSkeleton } from "@/components/shop/GenreTiles";
import { ByBookLanguage } from "@/components/shop/home/ByBookLanguage";
import { FeaturedBooks } from "@/components/shop/home/FeaturedBooks";
import { HowItWorks } from "@/components/shop/home/HowItWorks";
import { MoodTiles } from "@/components/shop/home/MoodTiles";
import { PersonalShelves } from "@/components/shop/personal/PersonalShelves";
import { SearchBar } from "@/components/shop/SearchBar";
import { Shelf } from "@/components/shop/Shelf";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Tabs } from "@/components/ui/Tabs";
import { routes } from "@/lib/routes";
import { getBooks, getCollections, getGenreTree } from "@/lib/server-api";

const SHELF_SIZE = 10;
/** Genres in "Popular by genre": the biggest ones, five books each. */
const POPULAR_GENRES = 4;
const POPULAR_SIZE = 5;
/**
 * "Under €10": books whose fixed price is low. Never a discount shelf: new books have one
 * publisher price by law (Buchpreisbindung, DECISIONS D6), so there is nothing to mark down.
 */
const LOW_PRICE_CENTS = 1000;

async function FeaturedGenres() {
  return <GenreTiles tree={await getGenreTree()} />;
}

async function Bestsellers() {
  const { items } = await getBooks({ sort: "relevance", limit: SHELF_SIZE });
  return <BookGrid books={items} />;
}

async function NewReleases() {
  const { items } = await getBooks({ sort: "newest", limit: SHELF_SIZE });
  return <BookGrid books={items} />;
}

async function AwardWinners() {
  const { items } = await getBooks({ awardWinner: true, sort: "relevance", limit: SHELF_SIZE });
  return <BookGrid books={items} />;
}

async function UnderTenEuros() {
  const { items } = await getBooks({
    priceMaxCents: LOW_PRICE_CENTS,
    sort: "relevance",
    limit: SHELF_SIZE,
  });
  return <BookGrid books={items} />;
}

async function RecentlyAdded() {
  const { items } = await getBooks({ sort: "added", limit: SHELF_SIZE });
  return <BookGrid books={items} />;
}

/** The biggest sub-genres, most popular books first, one tab each. */
async function PopularByGenre() {
  const genres = (await getGenreTree())
    .flatMap((parent) => parent.children)
    .sort((a, b) => b.bookCount - a.bookCount)
    .slice(0, POPULAR_GENRES);
  const shelves = await Promise.all(
    genres.map(async (genre) => ({
      genre,
      books: (await getBooks({ genre: genre.slug, sort: "relevance", limit: POPULAR_SIZE })).items,
    })),
  );
  return (
    <Tabs
      label="Popular by genre"
      tabs={shelves.map(({ genre, books }) => ({
        id: genre.slug,
        label: genre.name,
        content: (
          <div className="grid gap-4 pt-5">
            <BookGrid books={books} />
            <Link
              href={routes.genre(genre.slug)}
              className="justify-self-start text-sm font-medium text-accent underline-offset-4 hover:underline"
            >
              All {genre.name.toLowerCase()} books <span aria-hidden>→</span>
            </Link>
          </div>
        ),
      }))}
    />
  );
}

/**
 * ★ Staff-curated shelves of one kind (CHECKLIST 25.2), from the collections showing
 * today. Nothing at all when there are none: no heading over an empty shelf.
 */
async function CuratedShelves({ kind }: { kind: CollectionKind }) {
  const { items } = await getCollections();
  return items
    .filter((c) => c.kind === kind)
    .map((c) => (
      <Shelf
        key={c.slug}
        eyebrow={COLLECTION_KIND_LABEL[c.kind]}
        title={c.title}
        description={c.description ?? undefined}
        href={routes.collection(c.slug)}
      >
        <BookGrid books={shelfBooks(c.books, COLLECTION_SHELF_SIZE).map((b) => b.book)} />
      </Shelf>
    ));
}

/** Curated shelves load with the page's other data; no skeleton for a shelf that may not exist. */
function Curated({ kind }: { kind: CollectionKind }) {
  return (
    <SectionErrorBoundary title="Couldn't load this shelf">
      <Suspense fallback={null}>
        <CuratedShelves kind={kind} />
      </Suspense>
    </SectionErrorBoundary>
  );
}

/**
 * The hero and search are static (instant from the CDN); each data section streams in
 * on its own, with its own skeleton and error card.
 */
export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid w-full max-w-4xl justify-items-center gap-4 px-4 pt-8 pb-6 text-center sm:pt-10 sm:pb-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
            Smart discovery · English &amp; German books
          </p>
          <h1 className="font-serif text-5xl leading-[1.05] tracking-tight text-balance sm:text-6xl">
            Describe the book.
            <br />
            <span className="text-ink-muted italic">We&apos;ll find it on the shelf.</span>
          </h1>
          <p className="max-w-xl text-lg text-pretty text-ink-muted">
            Find books by mood, story or budget. Search naturally, and we&apos;ll match your request
            with books that are in stock.
          </p>
          <SearchBar variant="hero" className="mt-1 max-w-2xl" />
          <ExamplePrompts />
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-7xl gap-16 px-4 pt-2 pb-14 sm:px-6">
        {/* Real books straight under the hero: the shop has to look like it sells books. */}
        <Shelf
          title="Discover your next read"
          description="Popular and in stock right now."
          href={routes.books()}
        >
          <SectionErrorBoundary title="Couldn't load books">
            <Suspense
              fallback={<BookGridSkeleton count={6} className="lg:grid-cols-6 xl:grid-cols-6" />}
            >
              <ByBookLanguage>
                {{
                  en: <FeaturedBooks language="en" />,
                  de: <FeaturedBooks language="de" />,
                }}
              </ByBookLanguage>
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        {/* Per reader, in the browser: nothing for a first-time guest. */}
        <PersonalShelves />

        <Shelf
          title="Browse by mood"
          description="Each one is a smart search: the words on the tile are what it searches for."
        >
          <MoodTiles />
        </Shelf>

        <Shelf title="How Shelfwise finds your books">
          <HowItWorks />
        </Shelf>

        <Shelf title="Browse by genre" href={routes.books()}>
          <SectionErrorBoundary title="Couldn't load genres">
            <Suspense fallback={<GenreTilesSkeleton />}>
              <FeaturedGenres />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Curated kind="STAFF_PICKS" />

        <Shelf
          title="Bestsellers"
          description="What other readers are buying right now."
          href={routes.books()}
        >
          <SectionErrorBoundary title="Couldn't load bestsellers">
            <Suspense fallback={<BookGridSkeleton count={SHELF_SIZE} />}>
              <Bestsellers />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Curated kind="SEASONAL" />

        <Shelf
          title="Award winners"
          description="Books whose story won a literary prize."
          href={`${routes.books()}?award=won`}
        >
          <SectionErrorBoundary title="Couldn't load award winners">
            <Suspense fallback={<BookGridSkeleton count={SHELF_SIZE} />}>
              <AwardWinners />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Shelf title="Popular by genre" description="What readers buy most in our biggest genres.">
          <SectionErrorBoundary title="Couldn't load popular books">
            <Suspense fallback={<BookGridSkeleton count={POPULAR_SIZE} />}>
              <PopularByGenre />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Shelf
          title="Under €10"
          description="Books with a low price, the same in every German bookshop."
          href={`${routes.books()}?priceMax=${LOW_PRICE_CENTS / 100}`}
        >
          <SectionErrorBoundary title="Couldn't load books under €10">
            <Suspense fallback={<BookGridSkeleton count={SHELF_SIZE} />}>
              <UnderTenEuros />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Curated kind="BOOK_CLUB" />

        <Shelf
          title="New releases"
          description="The most recently published books on our shelves."
          href={`${routes.books()}?sort=newest`}
        >
          <SectionErrorBoundary title="Couldn't load new releases">
            <Suspense fallback={<BookGridSkeleton count={SHELF_SIZE} />}>
              <NewReleases />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Shelf
          title="Recently added"
          description="The latest books on our shelves, whenever they were published."
          href={`${routes.books()}?sort=added`}
        >
          <SectionErrorBoundary title="Couldn't load recently added books">
            <Suspense fallback={<BookGridSkeleton count={SHELF_SIZE} />}>
              <RecentlyAdded />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>
      </div>
    </>
  );
}
