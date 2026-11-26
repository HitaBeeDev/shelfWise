import { COLLECTION_SHELF_SIZE, type CollectionKind } from "@shelfwise/shared";
import Link from "next/link";
import { Suspense } from "react";

import { BookGrid, BookGridSkeleton } from "@/components/shop/BookGrid";
import { COLLECTION_KIND_LABEL, shelfBooks } from "@/components/shop/collections/collection-labels";
import { GenreTiles, GenreTilesSkeleton } from "@/components/shop/GenreTiles";
import { Band } from "@/components/shop/home/Band";
import { ByBookLanguage } from "@/components/shop/home/ByBookLanguage";
import { HowMatching } from "@/components/shop/home/HowMatching";
import { MoodTiles } from "@/components/shop/home/MoodTiles";
import { PopularBooks } from "@/components/shop/home/PopularBooks";
import { SearchHero } from "@/components/shop/home/SearchHero";
import { ShoppingInfo } from "@/components/shop/home/ShoppingInfo";
import { PersonalShelves } from "@/components/shop/personal/PersonalShelves";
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
 * The hero's words and search are static (instant from the CDN); its live search demo and
 * every data section stream in on their own, with their own skeleton and error card.
 * Sections that depend on the book language render both languages and show the chosen one.
 *
 * The page alternates bands (docs/DESIGN.md "Rhythm"): ivory for the hero and what's
 * popular, warm charcoal for editorial discovery, ivory for how matching works, sand for
 * browsing the collections, ivory for genres and shop facts.
 */
export default function HomePage() {
  return (
    <>
      <SearchHero />

      <Band className="lg:pb-16">
        <Shelf
          title="Popular right now"
          description="What readers are buying, in stock today."
          href={routes.books()}
        >
          <SectionErrorBoundary title="Couldn't load popular books">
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
      </Band>

      <Band tone="night">
        <Shelf
          eyebrow="Discover by feeling"
          title="Stories worth staying up for."
          description="Each one is a search you could have typed yourself."
          className="scroll-mt-24"
          id="moods"
        >
          <MoodTiles />
        </Shelf>

        <Curated kind="STAFF_PICKS" />
      </Band>

      <Band>
        <Shelf
          eyebrow="How Shelfwise reads you"
          title="Understand the match."
          description="Three rules behind every search, and the reason they make the results trustworthy."
        >
          <HowMatching />
        </Shelf>
      </Band>

      <Band tone="sand">
        <Shelf
          title="New on the shelf"
          description="The latest books we've added, whenever they were published."
          href={`${routes.books()}?sort=added`}
        >
          <SectionErrorBoundary title="Couldn't load new books">
            <Suspense fallback={<BookGridSkeleton count={SHELF_SIZE} />}>
              <RecentlyAdded />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Curated kind="SEASONAL" />

        <Shelf title="Popular by genre" description="What readers buy most in our biggest genres.">
          <SectionErrorBoundary title="Couldn't load popular books">
            <Suspense fallback={<BookGridSkeleton count={POPULAR_SIZE} />}>
              <PopularByGenre />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Shelf
          title="Prize winners"
          description="Books whose story won a literary prize."
          href={`${routes.books()}?award=won`}
        >
          <SectionErrorBoundary title="Couldn't load prize winners">
            <Suspense fallback={<BookGridSkeleton count={SHELF_SIZE} />}>
              <AwardWinners />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

        <Curated kind="BOOK_CLUB" />

        <Shelf
          title="Under €10"
          description="Fixed prices, so the same low price as in every German bookshop."
          href={`${routes.books()}?priceMax=${LOW_PRICE_CENTS / 100}`}
        >
          <SectionErrorBoundary title="Couldn't load books under €10">
            <Suspense fallback={<BookGridSkeleton count={SHELF_SIZE} />}>
              <UnderTenEuros />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>
      </Band>

      <Band>
        <Shelf title="Browse by genre" href={routes.books()}>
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
