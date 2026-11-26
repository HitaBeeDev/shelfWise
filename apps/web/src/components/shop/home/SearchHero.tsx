import { Suspense } from "react";

import {
  BrowseLink,
  ConnectedStage,
  HeroGrid,
  HeroPreviewProvider,
  HeroSearch,
} from "./HeroDiscovery";
import { HeroEntranceStyles } from "./HeroEntrance";
import { exampleSearches, spotlightCollections } from "./showcase";

/** The headline block: static, so it is in the first HTML and never waits for data. */
function Intro() {
  return (
    <div className="grid gap-3">
      <h1
        id="hero-title"
        data-enter="headline"
        className="font-serif text-[2.75rem] leading-[1.02] tracking-[-0.025em] text-balance sm:text-[3.5rem] xl:text-[4.25rem]"
      >
        Books beyond the obvious.
      </h1>
      <p
        data-enter="intro"
        className="max-w-[25rem] text-[1.0625rem] leading-[1.55] text-pretty text-ink-muted"
      >
        Search by title or author, or describe the story you&apos;re in the mood for.
      </p>
    </div>
  );
}

/** The books: the only part of the hero that waits for data. */
async function LoadedStage() {
  const [collections, searches] = await Promise.all([
    spotlightCollections().catch(() => []),
    exampleSearches().catch(() => ({ en: [], de: [] })),
  ]);
  const editorial = collections[0];
  // No books to show: the empty stage stays, the search and browsing still work.
  if (!editorial || editorial.books.length === 0) return <StagePlaceholder />;
  return <ConnectedStage editorial={editorial} searches={searches} />;
}

/** The stage's footprint while the books load, so nothing shifts when they arrive. */
function StagePlaceholder() {
  return (
    <div aria-hidden className="grid gap-2">
      <div className="relative aspect-[4/3] sm:aspect-[2/1]">
        <div className="absolute inset-x-0 top-[2%] mx-auto aspect-square h-[96%] rounded-full bg-accent-soft/50" />
      </div>
      <div className="min-h-[9.5rem]" />
    </div>
  );
}

/**
 * ★ The home page hero: search is the main action and browsing the alternative, beside a
 * stage of real catalog books. The words, search box and link are rendered once, with the
 * page, and play their entrance once; only the stage streams in.
 */
export function SearchHero() {
  return (
    <section
      aria-labelledby="hero-title"
      // Desktop: the whole first screen under the demo strip (26px) and header (65px),
      // capped so very tall monitors don't get a sea of empty space.
      className="flex flex-col overflow-x-clip border-b border-line lg:min-h-[min(calc(100svh-5.8125rem),56.25rem)]"
    >
      <HeroEntranceStyles />
      <HeroPreviewProvider>
        <HeroGrid
          left={
            <>
              <Intro />
              <HeroSearch />
              <BrowseLink />
            </>
          }
          right={
            <Suspense fallback={<StagePlaceholder />}>
              <LoadedStage />
            </Suspense>
          }
        />
      </HeroPreviewProvider>
    </section>
  );
}
