"use client";

import type { Language } from "@shelfwise/shared";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import { SearchBar } from "@/components/shop/SearchBar";
import { useBookLanguage } from "@/lib/book-language";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { HeroStage } from "./HeroStage";
import type { ExampleSearch, SpotlightCollection } from "./showcase";

/** The id the header watches: once this box scrolls away, the header shows its own search. */
export const HERO_SEARCH_ID = "hero-search";

/**
 * ★ The hero, quiet until touched: a headline, one search box and one link on the left;
 * three real covers on the right. Focusing the box offers example searches; picking one
 * fills the box and turns the stage into a preview of what that search really finds
 * (Enter shows every result). The shop's picks come back with one click.
 */
export function HeroDiscovery({
  intro,
  editorial,
  searches,
}: {
  intro: ReactNode;
  editorial: SpotlightCollection;
  searches: Record<Language, ExampleSearch[]>;
}) {
  const language = useBookLanguage();
  const examples = searches[language].length > 0 ? searches[language] : searches.en;
  const [previewQ, setPreviewQ] = useState<string | null>(null);
  const preview = examples.find((s) => s.q === previewQ) ?? null;

  return (
    <HeroGrid
      left={
        <>
          {intro}
          <div id={HERO_SEARCH_ID} data-enter="search" className="relative z-20">
            <SearchBar
              variant="hero"
              submitLabel="Find books"
              examples={examples.map(({ q, label, lang }) => ({ q, label, lang }))}
              onExample={setPreviewQ}
            />
          </div>
          <BrowseLink />
        </>
      }
      right={
        <HeroStage
          editorial={editorial}
          preview={preview}
          onClosePreview={() => setPreviewQ(null)}
        />
      }
    />
  );
}

/** The second way in: a quiet link, not a second button. */
export function BrowseLink() {
  return (
    <Link
      href={routes.books()}
      data-enter="link"
      className={cn(
        "group/browse justify-self-start rounded-sm text-[0.9375rem] font-medium text-accent",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    >
      Or browse all books{" "}
      <span
        aria-hidden
        className="inline-block transition-transform duration-(--motion-press) ease-emphasis group-hover/browse:translate-x-1"
      >
        →
      </span>
    </Link>
  );
}

/**
 * The shared layout, also used while loading so nothing shifts. 5/12 words, 7/12 books.
 * While the search's suggestions are open, the books step back so the list has the stage.
 */
export function HeroGrid({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="group/hero mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-10 px-4 pt-8 pb-12 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:pt-12 lg:pb-14">
      <div className="relative z-10 grid content-center gap-6">{left}</div>
      <div className="transition-opacity duration-(--motion-menu) ease-page lg:group-has-[[role=combobox][aria-expanded=true]]/hero:opacity-50">
        {right}
      </div>
    </div>
  );
}
