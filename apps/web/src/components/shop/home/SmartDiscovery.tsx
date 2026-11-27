"use client";

import type { Language } from "@shelfwise/shared";
import { useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { isStrictConstraint } from "@/components/shop/search/SearchChips";
import { Link, useLang, useT } from "@/i18n/client";
import { INTL_LOCALE, type Locale } from "@/i18n/config";
import { localizeSearchText } from "@/i18n/search-text";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { ExampleSearch, ShowcaseBook } from "./showcase";

/** Books shown per example. */
const SHOWN = 4;

/**
 * "Why this matches", as a sentence built only from the ranking's own reasons for this
 * book ("mystery", "under €12", "well rated"). Nothing is invented: no reasons, no sentence.
 */
function whyItMatches(reasons: string[], t: ReturnType<typeof useT>, lang: Locale): string | null {
  if (reasons.length === 0) return null;
  const parts = reasons.map((r) =>
    r === "matches your words" ? t("smart.describedLikeYou") : localizeSearchText(lang, r),
  );
  // "a, b and c" / "a, b und c" from Intl, in the page's language.
  const sentence = new Intl.ListFormat(INTL_LOCALE[lang], { type: "conjunction" }).format(parts);
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ".";
}

/** Mount-in for results: a short rise, staggered. */
const enter =
  "transition-[opacity,translate] duration-(--motion-results) ease-emphasis starting:translate-y-2 starting:opacity-0";

/**
 * ★ Smart discovery, as a small shopping experience: pick an example request, see how it
 * was read (hard limits always applied, preferences that shape the ranking) and the books
 * it really finds, each with its grounded reasons and real price and stock. The same
 * searches as the hero, cached on the server; switching is instant and plays nothing.
 */
export function SmartDiscovery({ searches }: { searches: Record<Language, ExampleSearch[]> }) {
  const language = useLang();
  const t = useT();
  const examples = searches[language].length > 0 ? searches[language] : searches.en;
  const id = useId();
  const [index, setIndex] = useState(0);
  const search = examples[Math.min(index, examples.length - 1)];
  if (!search) return null;

  const strict = search.chips.filter((c) => isStrictConstraint(c.constraint));
  const preferences = search.chips.filter((c) => !isStrictConstraint(c.constraint));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,9fr)] lg:gap-12">
      {/* The requests, as tabs. */}
      <div className="grid content-start gap-3">
        <div
          role="tablist"
          aria-label={t("smart.requests")}
          aria-orientation="vertical"
          className="grid gap-2"
        >
          {examples.map((example, i) => {
            const selected = example.q === search.q;
            return (
              <button
                key={example.q}
                type="button"
                role="tab"
                id={`${id}-tab-${i}`}
                aria-selected={selected}
                aria-controls={`${id}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setIndex(i)}
                onKeyDown={(e) => {
                  const step =
                    e.key === "ArrowDown" || e.key === "ArrowRight"
                      ? 1
                      : e.key === "ArrowUp" || e.key === "ArrowLeft"
                        ? -1
                        : 0;
                  if (!step) return;
                  e.preventDefault();
                  const next = (i + step + examples.length) % examples.length;
                  setIndex(next);
                  document.getElementById(`${id}-tab-${next}`)?.focus();
                }}
                className={cn(
                  "grid gap-1 rounded-lg border px-4 py-3.5 text-left",
                  "transition-[background-color,border-color] duration-(--motion-hover)",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  selected
                    ? "border-accent bg-accent-soft"
                    : "border-line bg-surface hover:border-line-strong",
                )}
              >
                <span className="text-xs font-medium text-ink-muted">{t("smart.request")}</span>
                <span lang={example.lang} className="font-serif text-lg leading-snug text-ink">
                  “{example.q}”
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${index}`}
        className="grid content-start gap-6"
      >
        {/* How it was read, in plain words. */}
        <div key={`read-${search.q}`} className={cn("grid gap-3", enter)}>
          <p className="text-sm font-medium text-ink">{t("smart.understood")}</p>
          <ul className="flex flex-wrap gap-2">
            {strict.map((chip) => (
              <li
                key={chip.constraint}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-ink"
              >
                <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
                  <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
                  <path
                    d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                </svg>
                {localizeSearchText(language, chip.label)}
                <span className="sr-only"> {t("smart.alwaysApplied")}</span>
              </li>
            ))}
            {preferences.map((chip) => (
              <li
                key={chip.constraint}
                className="rounded-full border border-accent/40 bg-surface px-3 py-1 text-sm font-medium text-accent"
              >
                {localizeSearchText(language, chip.label)}
                <span className="sr-only"> {t("smart.preference")}</span>
              </li>
            ))}
            {search.chips.length === 0 && (
              <li className="rounded-full border border-dashed border-line-strong px-3 py-1 text-sm text-ink-muted">
                {t("smart.noLimits")}
              </li>
            )}
          </ul>
          <p className="text-sm text-ink-muted">
            <span className="font-medium text-ink">{t("smart.legendStrict")}</span>{" "}
            {t("smart.legendRest")}
          </p>
        </div>

        <ol aria-label={t("smart.matching")} className="grid gap-4 sm:grid-cols-2">
          {search.books.slice(0, SHOWN).map((book, i) => (
            <li
              key={`${search.q}-${book.id}`}
              className={enter}
              style={{ transitionDelay: `calc(var(--motion-stagger) * ${i + 1})` }}
            >
              <ResultCard book={book} />
            </li>
          ))}
        </ol>

        <Link
          href={routes.search(search.q)}
          className={cn(
            "inline-flex h-11 items-center gap-2 justify-self-start rounded-md bg-accent px-5 text-sm font-medium text-accent-ink",
            "transition-[background-color,scale] duration-(--motion-press) hover:bg-accent-hover active:scale-[0.97]",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        >
          {t("smart.seeAll", { count: search.total })} <span aria-hidden>→</span>
        </Link>
      </div>
    </div>
  );
}

function ResultCard({ book }: { book: ShowcaseBook }) {
  const t = useT();
  const lang = useLang();
  const why = whyItMatches(book.matchReasons, t, lang);
  return (
    <Link
      href={routes.book(book.slug)}
      className={cn(
        "group grid h-full grid-cols-[5.5rem_1fr] gap-4 rounded-lg bg-surface p-3 pr-4",
        "transition-[box-shadow] duration-(--motion-hover) hover:shadow-md",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    >
      <span className="block transition-transform duration-(--motion-hover) ease-emphasis group-hover:-translate-y-1 group-focus-visible:-translate-y-1">
        <BookCover
          title={book.title}
          authorNames={book.authorNames}
          coverId={book.coverId}
          imageUrl={book.coverUrl}
          genreSlug={book.genreSlug}
          sizes="88px"
        />
      </span>
      <span className="grid content-start gap-1">
        <span className="line-clamp-2 font-serif text-base leading-snug text-ink">
          {book.title}
        </span>
        <span className="truncate text-sm text-ink-muted">{book.authorNames}</span>
        <span className="text-sm">
          <span className="font-semibold text-ink tabular-nums">
            {formatCents(book.priceCents)}
          </span>
          <span className={cn("ml-2", book.stock <= 3 ? "text-warning" : "text-success")}>
            {book.stock === 0
              ? t("stock.out")
              : book.stock <= 3
                ? t("stock.few", { count: book.stock })
                : t("stock.in")}
          </span>
        </span>
        {why && (
          <span className="mt-1 text-sm text-ink-muted">
            <span className="font-medium text-accent">{t("smart.why")} </span>
            {why}
          </span>
        )}
      </span>
    </Link>
  );
}
