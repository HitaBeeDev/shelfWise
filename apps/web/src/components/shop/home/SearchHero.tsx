import { Suspense } from "react";

import { SearchBar } from "@/components/shop/SearchBar";

import { BrowseLink, HERO_SEARCH_ID, HeroDiscovery, HeroGrid } from "./HeroDiscovery";
import { HeroEntranceStyles } from "./HeroEntrance";
import { exampleSearches, spotlightCollections } from "./showcase";

/** The headline block: static, so it is in the first HTML and never waits for data. */
function Intro() {
  return (
    <div className="grid gap-4">
      <h1
        id="hero-title"
        data-enter="headline"
        className="font-serif text-[2.75rem] leading-[1.05] tracking-[-0.02em] text-balance sm:text-[3.5rem] xl:text-[3.875rem]"
      >
        Books beyond the obvious.
      </h1>
      <p
        data-enter="intro"
        className="max-w-[30rem] text-[1.0625rem] leading-[1.55] text-pretty text-ink-muted"
      >
        Search by title or author, or describe the story you&apos;re in the mood for, in English or
        German.
      </p>
    </div>
  );
}

async function LoadedHero() {
  // A failed load keeps the hero usable: words, search and browsing, no covers.
  const [collections, searches] = await Promise.all([
    spotlightCollections().catch(() => []),
    exampleSearches().catch(() => ({ en: [], de: [] })),
  ]);
  const editorial = collections[0];
  if (!editorial || editorial.books.length === 0) return <HeroSkeleton />;
  return <HeroDiscovery intro={<Intro />} editorial={editorial} searches={searches} />;
}

/**
 * While the books load: the same layout with the real search box and a quiet stage
 * placeholder, so the first screen is usable at once and nothing shifts when they arrive.
 */
function HeroSkeleton() {
  return (
    <HeroGrid
      left={
        <>
          <Intro />
          <div id={HERO_SEARCH_ID} data-enter="search" className="relative z-20">
            <SearchBar variant="hero" submitLabel="Find books" />
          </div>
          <BrowseLink />
        </>
      }
      right={
        <div aria-hidden className="mt-12 grid aspect-[4/3] place-items-center sm:aspect-[7/4]">
          <div className="aspect-square h-[94%] rounded-full bg-surface-sunken" />
        </div>
      }
    />
  );
}

/**
 * ★ The home page hero: search is the main action and browsing the alternative, beside an
 * editorial spotlight of real catalog books. If the books can't load, the hero still
 * offers search and browsing.
 */
export function SearchHero() {
  return (
    <section aria-labelledby="hero-title" className="overflow-x-clip border-b border-line">
      <HeroEntranceStyles />
      <Suspense fallback={<HeroSkeleton />}>
        <LoadedHero />
      </Suspense>
    </section>
  );
}
