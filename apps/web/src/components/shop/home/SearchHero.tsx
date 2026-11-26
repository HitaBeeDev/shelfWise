import { Suspense } from "react";

import { SearchBar } from "@/components/shop/SearchBar";
import { cn } from "@/lib/utils";

import { BrowseActions, HERO_SEARCH_ID, HeroDiscovery, HeroGrid } from "./HeroDiscovery";
import { exampleSearches, spotlightCollections } from "./showcase";

/** Entrance for the hero's words: a short rise, one after another, once. */
const rise =
  "transition-[opacity,translate] duration-(--motion-hero) ease-emphasis starting:translate-y-3 starting:opacity-0";

/** The headline block: static, so it is in the first HTML and never waits for data. */
function Intro() {
  return (
    <div className="grid gap-5">
      <p className={cn("text-xs font-semibold tracking-[0.16em] text-accent uppercase", rise)}>
        Shelfwise bookshop
      </p>
      <h1
        id="hero-title"
        className="max-w-[12ch] font-serif text-[2.5rem] leading-[1.06] tracking-[-0.02em] text-balance sm:text-[3.25rem] xl:text-[3.75rem]"
      >
        Discover books beyond the obvious.
      </h1>
      <p
        className={cn(
          "max-w-[32rem] text-[1.0625rem] leading-relaxed text-pretty text-ink-muted",
          rise,
        )}
        style={{ transitionDelay: "80ms" }}
      >
        Search by title, author, mood, setting or story. Find books that match what you&apos;re
        looking for, in English or German.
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
  if (collections.length === 0) return <HeroSkeleton />;
  return <HeroDiscovery intro={<Intro />} collections={collections} searches={searches} />;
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
          <div id={HERO_SEARCH_ID}>
            <SearchBar variant="hero" submitLabel="Find books" />
          </div>
          <BrowseActions />
        </>
      }
      right={
        <div
          aria-hidden
          className="aspect-[10/9] w-full rounded-lg bg-surface-sunken sm:aspect-[16/10]"
        />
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
      <Suspense fallback={<HeroSkeleton />}>
        <LoadedHero />
      </Suspense>
    </section>
  );
}
