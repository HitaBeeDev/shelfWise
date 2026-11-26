"use client";

import type { Language } from "@shelfwise/shared";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import { SearchBar } from "@/components/shop/SearchBar";
import { useBookLanguage } from "@/lib/book-language";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { BookSpotlight } from "./BookSpotlight";
import type { ExampleSearch, SpotlightCollection } from "./showcase";

/** Example searches under the box: three, so they sit on one or two tidy lines. */
const EXAMPLES = 3;

/** The id the header watches: once this box scrolls away, the header shows its own search. */
export const HERO_SEARCH_ID = "hero-search";

/**
 * ★ The hero's two halves, each with one job. Left: search, with example searches that
 * fill the box (the reader presses Enter) and browsing as the alternative. Right: the
 * editorial spotlight, collections chosen by the shop, never presented as search results.
 */
export function HeroDiscovery({
  intro,
  collections,
  searches,
}: {
  intro: ReactNode;
  collections: SpotlightCollection[];
  searches: Record<Language, ExampleSearch[]>;
}) {
  const language = useBookLanguage();
  const examples = (searches[language].length > 0 ? searches[language] : searches.en).slice(
    0,
    EXAMPLES,
  );
  const examplesLang = examples[0]?.lang ?? "en";
  // The chosen example, or nothing yet: the box starts empty and unfocused.
  const [chosen, setChosen] = useState<string | null>(null);

  return (
    <HeroGrid
      left={
        <>
          {intro}
          <div id={HERO_SEARCH_ID} className="mt-1 grid gap-4">
            <SearchBar
              // A chosen example fills the box and focuses it: remount with it as the text.
              key={chosen ?? "empty"}
              variant="hero"
              defaultValue={chosen ?? ""}
              autoFocus={chosen !== null}
              submitLabel="Find books"
            />
            {examples.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <p id="hero-examples" className="text-sm text-ink-muted">
                  {examplesLang === "de" ? "Try a search in German:" : "Try:"}
                </p>
                <ul aria-labelledby="hero-examples" className="flex flex-wrap gap-2">
                  {examples.map((example) => (
                    <li key={example.q}>
                      <button
                        type="button"
                        lang={example.lang}
                        onClick={() => setChosen(example.q)}
                        className={cn(
                          "rounded-full border border-line bg-surface px-3 py-1 text-[0.8125rem] text-ink",
                          "transition-[border-color,color,scale] duration-(--motion-press) active:scale-[0.97]",
                          "hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          chosen === example.q && "border-ink",
                        )}
                      >
                        {example.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <BrowseActions />
        </>
      }
      right={<BookSpotlight collections={collections} />}
    />
  );
}

/** The second way in, as a real action rather than a footnote. */
export function BrowseActions() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-6">
      <Link
        href={routes.books()}
        className={cn(
          "group/browse inline-flex h-11 items-center gap-2 rounded-md border border-ink px-5 text-sm font-medium text-ink",
          "transition-[background-color,color,scale] duration-(--motion-press) hover:bg-ink hover:text-paper active:scale-[0.97]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        )}
      >
        Browse all books
        <span
          aria-hidden
          className="transition-transform duration-(--motion-hover) group-hover/browse:translate-x-0.5"
        >
          →
        </span>
      </Link>
      <span className="text-sm text-ink-muted">By genre, price, format and language.</span>
    </div>
  );
}

/** The shared layout, also used by the loading state so nothing shifts. */
export function HeroGrid({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 pt-8 pb-14 sm:px-6 lg:grid-cols-[minmax(0,43fr)_minmax(0,57fr)] lg:gap-16 lg:pt-10 lg:pb-16">
      <div className="grid content-center gap-7">{left}</div>
      <div>{right}</div>
    </div>
  );
}
