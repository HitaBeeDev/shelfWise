import { Suspense } from "react";

import { T } from "@/i18n/client";

import {
  BrowseLink,
  ConnectedStage,
  HeroGrid,
  HeroPreviewProvider,
  HeroSearch,
} from "./HeroDiscovery";
import { HeroEntranceStyles } from "./HeroEntrance";
import { HeroSeen } from "./HeroSeen";
import { exampleSearches, spotlightCollections } from "./showcase";

/** The headline block: static, so it is in the first HTML and never waits for data. */
function Intro() {
  return (
    <div className="grid gap-5">
      <p data-enter="intro" className="flex items-center gap-3 text-sm text-ink-muted">
        <span aria-hidden className="h-px w-8 bg-bronze" />
        <T k="home.hero.eyebrow" />
      </p>
      {/* Two lines, each rising on its own (HeroEntrance); the second in forest italic. */}
      <h1 id="hero-title" className="font-serif text-display font-normal text-balance">
        <span data-enter="headline" className="block">
          <T k="home.hero.title" />
        </span>{" "}
        <em data-enter="headline2" className="block text-accent italic">
          <T k="home.hero.titleEmphasis" />
        </em>
      </h1>
      <p
        id="hero-lead"
        data-enter="intro"
        className="max-w-[30rem] text-lead text-pretty text-ink-muted"
      >
        <T k="home.hero.lead" />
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
  // A full shelf each: three books or the collection waits for more.
  const shelves = collections.filter((c) => c.books.length >= 3);
  // No books to show: the empty stage stays, the search and browsing still work.
  if (shelves.length === 0) return <StagePlaceholder />;
  return <ConnectedStage collections={shelves} searches={searches} />;
}

/** The stage's footprint while the books load, so nothing shifts when they arrive. */
function StagePlaceholder() {
  return (
    <div aria-hidden className="grid gap-2">
      <div className="aspect-[4/3] sm:aspect-[16/10]" />
      <div className="min-h-[12rem]" />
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
      // Sized by its content, not the screen: no empty band, and the next section shows.
      className="flex flex-col overflow-x-clip"
    >
      <HeroEntranceStyles />
      <HeroSeen />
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
