import { Suspense } from "react";

import { BookGrid, BookGridSkeleton } from "@/components/shop/BookGrid";
import { ExamplePrompts } from "@/components/shop/ExamplePrompts";
import { GenreTiles, GenreTilesSkeleton } from "@/components/shop/GenreTiles";
import { SearchBar } from "@/components/shop/SearchBar";
import { Shelf } from "@/components/shop/Shelf";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { routes } from "@/lib/routes";
import { getBooks, getGenreTree } from "@/lib/server-api";

const SHELF_SIZE = 10;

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

/**
 * The hero and search are static (instant from the CDN); each data section streams in
 * on its own, with its own skeleton and error card.
 */
export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="mx-auto grid w-full max-w-4xl justify-items-center gap-6 px-4 pt-16 pb-14 text-center sm:pt-24 sm:pb-20">
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
            English &amp; German books
          </p>
          <h1 className="font-serif text-5xl leading-[1.05] tracking-tight text-balance sm:text-6xl md:text-7xl">
            Describe the book.
            <br />
            <span className="text-ink-muted italic">We&apos;ll find it on the shelf.</span>
          </h1>
          <p className="max-w-xl text-lg text-pretty text-ink-muted">
            Mood, price, length, language, “like that one but…”. Ask in plain English or German, and
            get real books that are in stock.
          </p>
          <SearchBar variant="hero" className="mt-2 max-w-2xl" />
          <ExamplePrompts className="max-w-2xl" />
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-7xl gap-16 px-4 py-14 sm:px-6">
        <Shelf title="Browse by genre" href={routes.books()}>
          <SectionErrorBoundary title="Couldn't load genres">
            <Suspense fallback={<GenreTilesSkeleton />}>
              <FeaturedGenres />
            </Suspense>
          </SectionErrorBoundary>
        </Shelf>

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
      </div>
    </>
  );
}
