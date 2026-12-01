"use client";

import type { Language } from "@shelfwise/shared";
import { createContext, type ReactNode, use, useState } from "react";

import { SearchBar } from "@/components/shop/SearchBar";
import { Link, T, useLang, useT } from "@/i18n/client";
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

/** Shown in turn while the box is idle: the kind of thing people can type. */
const PLACEHOLDERS = {
  en: [
    "A haunting mystery set in a small town…",
    "Something like Donna Tartt…",
    "A short, funny novel for a weekend…",
  ],
  de: [
    "Ein spannender Krimi unter 12 Euro…",
    "Etwas wie Der Name der Rose…",
    "Ein kurzer Roman fürs Wochenende…",
  ],
} as const;

/**
 * ★ The hero's search, the main action: one box, and three real example searches under
 * it. Picking one fills the box (focused, ready for Enter) and turns the stage into a
 * preview of what that search finds. While nobody is using it, the placeholder slowly
 * suggests other things to type. Typed words go to the results page exactly as written.
 */
export function HeroSearch() {
  const language = useLang();
  const t = useT();
  const { previewQ, setPreviewQ } = use(PreviewContext);
  const examples = EXAMPLE_PROMPTS.filter((p) => p.lang === language);
  const chosen = examples.find((e) => e.q === previewQ);

  return (
    <div id={HERO_SEARCH_ID} data-enter="search" className="relative z-20 grid gap-3.5">
      <SearchBar
        // A chosen example fills the box: remount with it, focused but with suggestions shut.
        key={chosen?.q ?? "empty"}
        variant="hero"
        submitLabel={t("search.findBooks")}
        defaultValue={chosen?.q ?? ""}
        focusOnMount={chosen !== undefined}
        rotatingPlaceholders={PLACEHOLDERS[language]}
        describedBy="hero-search-hint"
      />
      {/* ★ What the box takes, in words that stay put: the placeholder above changes
          every few seconds (and disappears while typing), so it can't be the instruction
          (CHECKLIST §4.3). */}
      <p id="hero-search-hint" className="-mt-1.5 text-sm text-ink-muted">
        {t("search.staticHint")}
      </p>
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
        <p id="hero-try" className="mr-0.5 text-sm text-ink-muted">
          {t("home.try")}
        </p>
        <ul aria-labelledby="hero-try" className="contents">
          {examples.map(({ q, lang }) => {
            const pressed = q === previewQ;
            return (
              <li key={q}>
                <button
                  type="button"
                  lang={lang}
                  aria-pressed={pressed}
                  onClick={() => setPreviewQ(pressed ? null : q)}
                  className={cn(
                    "h-8 rounded-full border px-3 text-[0.8125rem] whitespace-nowrap text-ink pointer-coarse:h-11 pointer-coarse:px-4",
                    "transition-[background-color,border-color,scale] duration-[120ms] active:scale-[0.97]",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    pressed
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-surface/70 hover:border-line-strong hover:bg-surface",
                  )}
                >
                  {EXAMPLE_LABELS[q] ?? q}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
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
      <T k="home.browseAll" />{" "}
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
 * The layout: about 44% words, 56% books. While the search's suggestions are open, the books
 * step back so the list has the stage.
 */
export function HeroGrid({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="group/hero mx-auto grid w-full max-w-7xl flex-1 grid-cols-[minmax(0,1fr)] content-center items-center gap-10 px-4 pt-8 pb-12 sm:px-6 lg:grid-cols-[minmax(0,11fr)_minmax(0,14fr)] lg:gap-16 lg:pt-8 lg:pb-10">
      <div className="relative z-10 grid content-center gap-5 lg:-mt-6">{left}</div>
      <div className="transition-opacity duration-(--motion-menu) ease-page lg:group-has-[[role=combobox][aria-expanded=true]]/hero:opacity-50">
        {right}
      </div>
    </div>
  );
}
