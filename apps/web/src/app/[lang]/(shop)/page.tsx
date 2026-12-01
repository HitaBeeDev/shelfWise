import type { CollectionKind } from "@shelfwise/shared";
import { COLLECTION_SHELF_SIZE } from "@shelfwise/shared";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";

import { HomeJsonLd } from "@/components/seo/HomeJsonLd";
import { BookCard } from "@/components/shop/BookCard";
import { BookGrid, BookGridSkeleton } from "@/components/shop/BookGrid";
import { shelfBooks } from "@/components/shop/collections/collection-labels";
import { GenreTiles, GenreTilesSkeleton } from "@/components/shop/GenreTiles";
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
import { T } from "@/i18n/client";
import { isLocale } from "@/i18n/config";
import { getLang, localeAlternates } from "@/i18n/server";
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
    <ShelfScroller labelKey="home.new.title">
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
        eyebrow={<T k={`collection.kind.${c.kind}`} />}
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
    <SectionErrorBoundary title={<T k="error.loadShelf" />}>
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
/**
 * The site language is also the book language: German pages open with German books.
 * Read inside each streamed section, so the page shell never waits on the URL.
 */
async function languageOf(params: PageProps<"/[lang]">["params"]) {
  const { lang } = await params;
  return isLocale(lang) ? lang : "en";
}

async function Popular({ params }: { params: PageProps<"/[lang]">["params"] }) {
  return <PopularBooks language={await languageOf(params)} />;
}

/** The WebSite + shop JSON-LD, in the page's language (streams like the rest). */
async function StructuredData({ params }: { params: PageProps<"/[lang]">["params"] }) {
  return <HomeJsonLd lang={await languageOf(params)} />;
}

async function Moods({ params }: { params: PageProps<"/[lang]">["params"] }) {
  return <MoodTiles language={await languageOf(params)} />;
}

/** Title and description come from the layout; the page adds its language versions. */
export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: localeAlternates(routes.home(), await getLang(params)) };
}

export default function HomePage({ params }: PageProps<"/[lang]">) {
  return (
    <>
      <Suspense fallback={null}>
        <StructuredData params={params} />
      </Suspense>
      <SearchHero />

      <Band>
        <Shelf
          eyebrow={<T k="home.popular.eyebrow" />}
          title={<T k="home.popular.title" />}
          description={<T k="home.popular.description" />}
          headingId="shelf-worth-discovering"
          href={routes.books()}
        >
          <SectionErrorBoundary title={<T k="error.loadBooks" />}>
            <Suspense
              fallback={<BookGridSkeleton count={5} className="lg:grid-cols-5 xl:grid-cols-5" />}
            >
              <Popular params={params} />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        {/* Per reader, in the browser: nothing for a first-time guest. */}
        <PersonalShelves />

        <Shelf
          eyebrow={<T k="home.moods.eyebrow" />}
          title={<T k="home.moods.title" />}
          description={<T k="home.moods.description" />}
          headingId="shelf-moods"

          id="moods"
        >
          <SectionErrorBoundary title={<T k="error.loadMoods" />}>
            <Suspense fallback={<Skeleton className="h-72 w-full" />}>
              <Moods params={params} />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>
      </Band>

      <Band white>
        <Shelf
          eyebrow={<T k="home.smart.eyebrow" />}
          title={<T k="home.smart.title" />}
          description={<T k="home.smart.description" />}
          headingId="shelf-smart-discovery"
        >
          <SectionErrorBoundary title={<T k="error.loadExamples" />}>
            <Suspense fallback={<Skeleton className="h-96 w-full" />}>
              <Discovery />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>
      </Band>

      <Band>
        <Shelf
          title={<T k="home.new.title" />}
          description={<T k="home.new.description" />}
          headingId="shelf-new-arrivals"
          href={`${routes.books()}?sort=added`}
        >
          <SectionErrorBoundary title={<T k="error.loadNew" />}>
            <Suspense
              fallback={<BookGridSkeleton count={6} className="lg:grid-cols-6 xl:grid-cols-6" />}
            >
              <NewArrivals />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Curated kind="SEASONAL" />
        <Curated kind="BOOK_CLUB" />

        <Shelf title={<T k="home.genres.title" />} headingId="shelf-genres" href={routes.books()}>
          <SectionErrorBoundary title={<T k="error.loadGenres" />}>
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
