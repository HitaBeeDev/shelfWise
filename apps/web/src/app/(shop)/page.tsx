import type { CollectionKind } from "@shelfwise/shared";
import { COLLECTION_SHELF_SIZE } from "@shelfwise/shared";
import type { ReactNode } from "react";
import { Suspense } from "react";

import { BookCard } from "@/components/shop/BookCard";
import { BookGrid, BookGridSkeleton } from "@/components/shop/BookGrid";
import { COLLECTION_KIND_LABEL, shelfBooks } from "@/components/shop/collections/collection-labels";
import { GenreTiles, GenreTilesSkeleton } from "@/components/shop/GenreTiles";
import { ByBookLanguage } from "@/components/shop/home/ByBookLanguage";
import { MoodTiles } from "@/components/shop/home/MoodTiles";
import { PopularBooks } from "@/components/shop/home/PopularBooks";
import { SearchHero } from "@/components/shop/home/SearchHero";
import { ShelfScroller } from "@/components/shop/home/ShelfScroller";
import { ShoppingInfo } from "@/components/shop/home/ShoppingInfo";
import { exampleSearches } from "@/components/shop/home/showcase";
import { SmartDiscovery } from "@/components/shop/home/SmartDiscovery";
import { PersonalShelves } from "@/components/shop/personal/PersonalShelves";
import { Shelf } from "@/components/shop/Shelf";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/lib/routes";
import { getBooks, getCollections, getGenreTree } from "@/lib/server-api";

/** Books on the "New arrivals" shelf. */
const NEW_ARRIVALS = 12;

async function FeaturedGenres() {
  return <GenreTiles tree={await getGenreTree()} />;
}

/** Ordered by when the shop added them, the catalog's own `added` sort: really new here. */
async function NewArrivals() {
  const { items } = await getBooks({ sort: "added", limit: NEW_ARRIVALS });
  return (
    <ShelfScroller label="new arrivals">
      {items.map((book) => (
        <li key={book.id}>
          <BookCard book={book} sizes="(min-width: 1280px) 200px, (min-width: 768px) 23vw, 44vw" />
        </li>
      ))}
    </ShelfScroller>
  );
}

async function Discovery() {
  return <SmartDiscovery searches={await exampleSearches()} />;
}

/**
 * Staff-curated shelves of one kind (CHECKLIST 25.2), from the collections showing today.
 * Nothing at all when there are none: no heading over an empty shelf.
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

function Curated({ kind }: { kind: CollectionKind }) {
  return (
    <SectionErrorBoundary title="Couldn't load this shelf">
      <Suspense fallback={null}>
        <CuratedShelves kind={kind} />
      </Suspense>
    </SectionErrorBoundary>
  );
}

/** One full-width band. White sets a section apart from the gallery-white page. */
function Band({ white, children }: { white?: boolean; children: ReactNode }) {
  return (
    <div className={white ? "border-y border-line bg-surface" : undefined}>
      <div className="mx-auto grid w-full max-w-7xl gap-16 px-4 py-14 sm:px-6 lg:py-20">
        {children}
      </div>
    </div>
  );
}

/**
 * The home page, product-led (docs/DESIGN.md "Home page"): a hero of real covers with
 * search as the main action, then shoppable books, moods, smart discovery shown as a small
 * shopping experience, new arrivals, editorial collections, genres and shop facts.
 * The hero's words and search box are static; every data section streams in on its own,
 * with its own skeleton and error card.
 */
export default function HomePage() {
  return (
    <>
      <SearchHero />

      <Band>
        <Shelf
          eyebrow="In stock today"
          title="Worth discovering"
          description="Books readers keep coming back for, ready to ship."
          href={routes.books()}
        >
          <SectionErrorBoundary title="Couldn't load these books">
            <Suspense
              fallback={<BookGridSkeleton count={6} className="lg:grid-cols-6 xl:grid-cols-6" />}
            >
              <ByBookLanguage>
                {{ en: <PopularBooks language="en" />, de: <PopularBooks language="de" /> }}
              </ByBookLanguage>
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        {/* Per reader, in the browser: nothing for a first-time guest. */}
        <PersonalShelves />

        <Shelf
          eyebrow="Discover by mood"
          title="What are you in the mood for?"
          description="Each one is a real search, with the books it finds."
          className="scroll-mt-24"
          id="moods"
        >
          <SectionErrorBoundary title="Couldn't load the moods">
            <Suspense fallback={<Skeleton className="h-72 w-full" />}>
              <ByBookLanguage>
                {{ en: <MoodTiles language="en" />, de: <MoodTiles language="de" /> }}
              </ByBookLanguage>
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>
      </Band>

      <Band white>
        <Shelf
          eyebrow="Smart discovery"
          title="Find a book your way"
          description="Describe a mood, a setting, a plot, a character or a budget, in English or German. Here is what a few requests really find."
        >
          <SectionErrorBoundary title="Couldn't load the example searches">
            <Suspense fallback={<Skeleton className="h-96 w-full" />}>
              <Discovery />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>
      </Band>

      <Band>
        <Shelf
          title="New arrivals"
          description="The latest books added to the shop, whenever they were published."
          href={`${routes.books()}?sort=added`}
        >
          <SectionErrorBoundary title="Couldn't load new arrivals">
            <Suspense
              fallback={<BookGridSkeleton count={6} className="lg:grid-cols-6 xl:grid-cols-6" />}
            >
              <NewArrivals />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Curated kind="SEASONAL" />
        <Curated kind="BOOK_CLUB" />

        <Shelf title="Explore genres" href={routes.books()}>
          <SectionErrorBoundary title="Couldn't load genres">
            <Suspense fallback={<GenreTilesSkeleton />}>
              <FeaturedGenres />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <ShoppingInfo />
      </Band>
    </>
  );
}
