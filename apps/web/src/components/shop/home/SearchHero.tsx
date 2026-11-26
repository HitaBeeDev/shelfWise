import { Suspense } from "react";

import { SearchBar } from "@/components/shop/SearchBar";
import { cn } from "@/lib/utils";

import { HeroDiscovery } from "./HeroDiscovery";
import { curatedPicks, exampleSearches } from "./showcase";

/** Entrance for the hero's words: a short rise, one after another, once. */
const rise =
  "transition-[opacity,translate] duration-(--motion-hero) ease-emphasis starting:translate-y-3 starting:opacity-0";

/** The headline block: static, so it is in the first HTML and never waits for data. */
function Intro() {
  return (
    <div className="grid gap-5">
      <p className={cn("text-xs font-semibold tracking-[0.18em] text-accent uppercase", rise)}>
        Discover your next read
      </p>
      <h1
        id="hero-title"
        className="font-serif text-[2.6rem] leading-[1.02] tracking-tight text-balance sm:text-6xl xl:text-[4.5rem]"
      >
        Find the book you didn&apos;t know you <em className="italic">needed</em>.
      </h1>
      <p
        className={cn("max-w-[33rem] text-lg text-pretty text-ink-muted", rise)}
        style={{ transitionDelay: "80ms" }}
      >
        Search by title or author, or describe a mood, a setting, a character or a budget, in
        English or German.
      </p>
    </div>
  );
}

async function LoadedHero() {
  // A failed load keeps the hero usable: words, search and browsing, no covers.
  const [curated, searches] = await Promise.all([
    curatedPicks().catch(() => null),
    exampleSearches().catch(() => ({ en: [], de: [] })),
  ]);
  if (!curated || curated.books.length === 0) return <HeroSkeleton />;
  return <HeroDiscovery intro={<Intro />} curated={curated} searches={searches} />;
}

/**
 * While the books load: the same layout with the real search box and a quiet cover
 * placeholder, so the first screen is usable at once and nothing shifts when they arrive.
 */
function HeroSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pt-8 pb-12 sm:px-6 lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] lg:gap-14 lg:pt-12 lg:pb-16">
      <div className="grid content-center gap-6">
        <Intro />
        <SearchBar variant="hero" submitLabel="Find books" />
      </div>
      <div aria-hidden className="aspect-[5/4] w-full rounded-[1.75rem] bg-surface-sunken" />
    </div>
  );
}

/**
 * ★ The home page hero, product-led: real covers from the catalog are the picture, the
 * search box is the main action, browsing the catalog is the alternative. If the books
 * can't load, the hero still offers search and browsing.
 */
export function SearchHero() {
  return (
    <section aria-labelledby="hero-title" className="border-b border-line">
      <Suspense fallback={<HeroSkeleton />}>
        <LoadedHero />
      </Suspense>
    </section>
  );
}
