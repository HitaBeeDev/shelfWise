"use client";

import type { Language } from "@shelfwise/shared";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import { SearchBar } from "@/components/shop/SearchBar";
import { useBookLanguage } from "@/lib/book-language";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { CoverComposition } from "./CoverComposition";
import type { CuratedPicks, ExampleSearch } from "./showcase";

const CURATED = "curated";

/**
 * ★ The hero's interactive half. It opens on the booksellers' picks; choosing an example
 * search fills the search box with it and swaps the covers for the books that search
 * really finds, with a link to all of them. Searching is one Enter away from there.
 * Nothing plays by itself.
 */
export function HeroDiscovery({
  intro,
  curated,
  searches,
}: {
  intro: ReactNode;
  curated: CuratedPicks;
  searches: Record<Language, ExampleSearch[]>;
}) {
  const language = useBookLanguage();
  const examples = searches[language].length > 0 ? searches[language] : searches.en;
  const [selected, setSelected] = useState<string>(CURATED);
  const search = examples.find((s) => s.q === selected);

  return (
    <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pt-8 pb-12 sm:px-6 lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] lg:gap-14 lg:pt-12 lg:pb-16">
      <div className="grid content-center gap-6">
        {intro}

        <SearchBar
          // A chosen example fills the box: remount with it as the starting text.
          key={search?.q ?? CURATED}
          variant="hero"
          defaultValue={search?.q ?? ""}
          submitLabel="Find books"
        />

        <div className="grid gap-2.5">
          <p id="hero-examples" className="text-sm font-medium text-ink-muted">
            Try something different
          </p>
          <ul aria-labelledby="hero-examples" className="flex flex-wrap gap-2">
            {[{ q: CURATED, label: "Booksellers’ picks", lang: undefined }, ...examples].map(
              (example) => {
                const pressed = selected === example.q;
                return (
                  <li key={example.q}>
                    <button
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => setSelected(example.q)}
                      lang={example.lang}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-sm font-medium",
                        "transition-[background-color,border-color,color,scale] duration-(--motion-press) active:scale-[0.97]",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        pressed
                          ? "border-accent bg-accent text-accent-ink"
                          : "border-line-strong bg-surface text-ink hover:border-accent hover:text-accent",
                      )}
                    >
                      {example.label}
                    </button>
                  </li>
                );
              },
            )}
          </ul>
        </div>

        <p className="text-sm text-ink-muted">
          Or{" "}
          <Link
            href={routes.books()}
            className="font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            browse all books
          </Link>{" "}
          by genre, price and format.
        </p>
      </div>

      <div className="grid gap-3">
        <CoverComposition
          setKey={selected}
          initial={selected === CURATED}
          books={search?.books ?? curated.books}
          tone={search ? "search" : "curated"}
          eyebrow={search ? `Top match of ${search.total} for this search` : curated.title}
        />
        <p
          aria-live="polite"
          className="flex flex-wrap items-baseline justify-between gap-2 px-1 text-sm"
        >
          <span className="text-ink-muted">
            {search ? (
              <>
                Real results for <span lang={search.lang}>“{search.q}”</span>
              </>
            ) : (
              "Picked by our booksellers, in stock today"
            )}
          </span>
          <Link
            href={search ? routes.search(search.q) : curated.href}
            className="font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {search ? `See all ${search.total} books` : "See the whole collection"}{" "}
            <span aria-hidden>→</span>
          </Link>
        </p>
      </div>
    </div>
  );
}
