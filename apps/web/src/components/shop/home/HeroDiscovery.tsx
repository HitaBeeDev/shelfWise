"use client";

import type { Language } from "@shelfwise/shared";
import Link from "next/link";
import { createContext, type ReactNode, use, useState } from "react";

import { SearchBar } from "@/components/shop/SearchBar";
import { useBookLanguage } from "@/lib/book-language";
import { EXAMPLE_LABELS, EXAMPLE_PROMPTS } from "@/lib/example-prompts";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { HeroStage } from "./HeroStage";
import type { ExampleSearch, SpotlightCollection } from "./showcase";

/** The id the header watches: once this box scrolls away, the header shows its own search. */
export const HERO_SEARCH_ID = "hero-search";

/**
 * The one piece of state the two halves share: which example search, if any, the stage
 * is previewing. It lives above both so the words and search box (static, rendered once)
 * never wait for, or re-render with, the books (streamed in).
 */
const PreviewContext = createContext<{
  previewQ: string | null;
  setPreviewQ: (q: string | null) => void;
}>({ previewQ: null, setPreviewQ: () => {} });

export function HeroPreviewProvider({ children }: { children: ReactNode }) {
  const [previewQ, setPreviewQ] = useState<string | null>(null);
  return <PreviewContext value={{ previewQ, setPreviewQ }}>{children}</PreviewContext>;
}

/**
 * ★ The hero's search: one box. Focused, it offers the example searches (known up front,
 * so nothing here waits for data); picking one fills the box and turns the stage into a
 * preview of what it really finds. Enter shows every result.
 */
export function HeroSearch() {
  const language = useBookLanguage();
  const { setPreviewQ } = use(PreviewContext);
  const examples = EXAMPLE_PROMPTS.filter((p) => p.lang === language).map(({ q, lang }) => ({
    q,
    lang,
    label: EXAMPLE_LABELS[q] ?? q,
  }));
  return (
    <div id={HERO_SEARCH_ID} data-enter="search" className="relative z-20">
      <SearchBar
        variant="hero"
        submitLabel="Find books"
        examples={examples}
        onExample={setPreviewQ}
      />
    </div>
  );
}

/** The stage, once its books have loaded, following the search's chosen example. */
export function ConnectedStage({
  editorial,
  searches,
}: {
  editorial: SpotlightCollection;
  searches: Record<Language, ExampleSearch[]>;
}) {
  const { previewQ, setPreviewQ } = use(PreviewContext);
  const preview = [...searches.en, ...searches.de].find((s) => s.q === previewQ) ?? null;
  return (
    <HeroStage editorial={editorial} preview={preview} onClosePreview={() => setPreviewQ(null)} />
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
 * The layout: 5/12 words, 7/12 books. While the search's suggestions are open, the books
 * step back so the list has the stage.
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
