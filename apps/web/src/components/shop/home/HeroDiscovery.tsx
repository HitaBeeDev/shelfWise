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
        // What the box takes, in words that stay put: the lead above the box. The
        // placeholder changes every few seconds, so it can't be the instruction (§4.3).
        describedBy="hero-lead"
      />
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

/**
 * The stage, once its books have loaded: the shop's collections, one at a time, chosen with
 * the tabs under the shelf, or the chosen example search's real top matches.
 */
export function ConnectedStage({
  collections,
  searches,
}: {
  collections: SpotlightCollection[];
  searches: Record<Language, ExampleSearch[]>;
}) {
  const t = useT();
  const { previewQ, setPreviewQ } = use(PreviewContext);
  const [current, setCurrent] = useState(0);
  const preview = [...searches.en, ...searches.de].find((s) => s.q === previewQ) ?? null;
  const editorial = collections[current] ?? collections[0]!;
  const name = (c: SpotlightCollection) => (c.labelKey ? t(c.labelKey) : c.label);

  const switcher =
    collections.length > 1 ? (
      <div className="flex justify-center">
        <ul
          aria-label={t("stage.collections")}
          className="flex max-w-full [scrollbar-width:none] gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden"
        >
          {collections.map((c, i) => {
            const on = i === current;
            return (
              <li key={c.slug}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCurrent(i)}
                  className={cn(
                    "relative h-10 px-3 text-sm whitespace-nowrap transition-colors duration-(--motion-hover)",
                    "after:absolute after:inset-x-3 after:bottom-1.5 after:h-px after:origin-left after:bg-ink",
                    "after:transition-transform after:duration-(--motion-menu) after:ease-emphasis",
                    "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    on
                      ? "font-medium text-ink after:scale-x-100"
                      : "text-ink-muted after:scale-x-0 hover:text-ink",
                  )}
                >
                  {name(c)}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    ) : null;

  return (
    <HeroStage
      editorial={editorial}
      preview={preview}
      onClosePreview={() => setPreviewQ(null)}
      switcher={switcher}
    />
  );
}

/** The second way in: an understated link, not a second button. */
export function BrowseLink() {
  return (
    <Link
      href={routes.books()}
      data-enter="link"
      className={cn(
        "group/browse justify-self-start rounded-sm text-[0.9375rem] font-medium text-ink",
        "underline decoration-line-strong decoration-1 underline-offset-[6px] hover:decoration-ink",
        "transition-[text-decoration-color] duration-(--motion-hover)",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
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
 * The layout, on the 12-column grid: words on 5–6 columns, the shelf on the rest. While
 * the search's suggestions are open, the books step back so the list has the stage.
 */
export function HeroGrid({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="group/hero mx-auto grid w-full max-w-shell grid-cols-1 items-center gap-12 px-5 pt-10 pb-14 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:pt-14 lg:pb-16">
      <div className="relative z-10 grid content-center gap-7 lg:col-span-6 xl:col-span-5">
        {left}
      </div>
      <div className="transition-opacity duration-(--motion-menu) ease-page lg:col-span-6 lg:group-has-[[role=combobox][aria-expanded=true]]/hero:opacity-50 xl:col-span-7">
        {right}
      </div>
    </div>
  );
}
