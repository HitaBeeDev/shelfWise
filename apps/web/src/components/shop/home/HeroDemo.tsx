"use client";

import type { Language } from "@shelfwise/shared";
import Link from "next/link";
import { type CSSProperties, useEffect, useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { isStrictConstraint } from "@/components/shop/search/SearchChips";
import { useBookLanguage } from "@/lib/book-language";
import { routes } from "@/lib/routes";
import { usePageVisible, usePrefersReducedMotion } from "@/lib/use-motion-preferences";
import { cn } from "@/lib/utils";

import type { HeroDemo as Demo } from "./hero-demos";

/** Per typed character. */
const TYPE_MS = 34;
/** The pause between "understood" and the books arriving, so each step can be seen. */
const READ_MS = 700;
/** How long a finished search stays before the next one starts. */
const HOLD_MS = 7000;

type Phase = "typing" | "reading" | "done";

/** Mount-in for anything that appears: opacity + a short rise, staggered by `i`. */
const enter =
  "transition-[opacity,translate] duration-(--motion-results) ease-emphasis starting:translate-y-2 starting:opacity-0";
const stagger = (i: number): CSSProperties => ({
  transitionDelay: `calc(var(--motion-stagger) * ${i})`,
});

/**
 * ★ The hero's centrepiece: real searches from this shop, played back. A query types
 * itself out, the chips show how it was read (hard limits vs preferences), then the top
 * matches arrive with their reasons. Every word comes from the API (hero-demos.ts).
 *
 * The first search is rendered complete on the server, so it works without JavaScript and
 * nothing jumps on load. After that it plays: pauses on hover and focus, in a background
 * tab, and on the pause button (WCAG 2.2.2); with reduced motion it never autoplays and
 * switching shows results at once.
 */
export function HeroDemo({ demos }: { demos: Record<Language, Demo[]> }) {
  const language = useBookLanguage();
  const list = demos[language].length > 0 ? demos[language] : demos.en.concat(demos.de);
  // A new language starts again from its first search.
  return <DemoPlayer key={language} demos={list} />;
}

function DemoPlayer({ demos }: { demos: Demo[] }) {
  const id = useId();
  const reduced = usePrefersReducedMotion();
  const visible = usePageVisible();
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("done");
  const [typed, setTyped] = useState(0);
  const [paused, setPaused] = useState(false);
  const [engaged, setEngaged] = useState(false);

  const demo = demos[index % demos.length]!;
  const autoplay = !reduced && !paused && !engaged && visible && demos.length > 1;

  const show = (next: number) => {
    setIndex(next);
    setTyped(0);
    setPhase(reduced ? "done" : "typing");
  };

  useEffect(() => {
    if (phase === "typing") {
      if (typed >= demo.q.length) {
        const t = setTimeout(() => setPhase("reading"), 160);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setTyped((n) => n + 1), TYPE_MS);
      return () => clearTimeout(t);
    }
    if (phase === "reading") {
      const t = setTimeout(() => setPhase("done"), READ_MS);
      return () => clearTimeout(t);
    }
    if (autoplay) {
      const t = setTimeout(() => show((index + 1) % demos.length), HOLD_MS);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `show` only sets state
  }, [phase, typed, demo.q.length, autoplay, index, demos.length]);

  const shownQuery = phase === "typing" ? demo.q.slice(0, typed) : demo.q;
  const strict = demo.chips.filter((c) => isStrictConstraint(c.constraint));
  const preferences = demo.chips.filter((c) => !isStrictConstraint(c.constraint));

  return (
    <div
      onPointerEnter={() => setEngaged(true)}
      onPointerLeave={() => setEngaged(false)}
      onFocus={() => setEngaged(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setEngaged(false);
      }}
      className={cn(
        "relative isolate grid min-h-[36rem] grid-rows-[auto_auto_1fr] overflow-hidden rounded-lg bg-stage text-stage-ink shadow-lg ring-1 ring-stage-line",
        "transition-[opacity,translate] delay-150 duration-(--motion-hero) ease-emphasis starting:translate-y-4 starting:opacity-0",
      )}
    >
      {/* Header: what this is, and the pause control. */}
      <div className="flex items-center justify-between gap-3 border-b border-stage-line px-5 py-3 sm:px-6">
        <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-stage-muted uppercase">
          <span aria-hidden className="relative flex size-2">
            <span className="absolute inset-0 animate-ping rounded-full bg-highlight/60 motion-reduce:hidden" />
            <span className="relative size-2 rounded-full bg-highlight" />
          </span>
          Live from the catalog
        </p>
        {demos.length > 1 && !reduced && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play the search demo" : "Pause the search demo"}
            className={cn(
              "grid size-8 place-items-center rounded-sm text-stage-muted hover:bg-stage-raised hover:text-stage-ink",
              "transition-[background-color,color,scale] duration-(--motion-press) active:scale-95",
              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-highlight",
            )}
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
              {paused ? <path d="M4.5 3v10l8.5-5z" /> : <path d="M4 3h3v10H4zM9 3h3v10H9z" />}
            </svg>
          </button>
        )}
      </div>

      {/* The searches, as tabs. */}
      <div
        role="tablist"
        aria-label="Example searches"
        className="flex [scrollbar-width:none] gap-1 overflow-x-auto border-b border-stage-line px-3 sm:px-4 [&::-webkit-scrollbar]:hidden"
      >
        {demos.map((d, i) => {
          const selected = i === index % demos.length;
          return (
            <button
              key={d.q}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={selected}
              aria-controls={`${id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => !selected && show(i)}
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                if (!step) return;
                e.preventDefault();
                const next = (i + step + demos.length) % demos.length;
                show(next);
                document.getElementById(`${id}-tab-${next}`)?.focus();
              }}
              lang={d.lang}
              className={cn(
                "relative max-w-[15rem] shrink-0 truncate px-2 py-2.5 text-left text-xs sm:text-sm",
                "transition-colors duration-(--motion-hover)",
                selected ? "text-stage-ink" : "text-stage-muted hover:text-stage-ink",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-highlight",
              )}
            >
              {d.q}
              {/* The underline doubles as the countdown to the next search. */}
              <span
                aria-hidden
                className={cn(
                  "absolute inset-x-2 bottom-0 h-0.5 origin-left bg-stage-line",
                  !selected && "hidden",
                )}
              >
                {selected && (
                  <span
                    key={`${index}-${phase}-${autoplay}`}
                    className={cn(
                      "absolute inset-0 origin-left bg-highlight",
                      autoplay && phase === "done"
                        ? "transition-transform ease-linear starting:scale-x-0"
                        : "",
                    )}
                    style={
                      autoplay && phase === "done" ? { transitionDuration: `${HOLD_MS}ms` } : {}
                    }
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${index % demos.length}`}
        className="grid content-start gap-5 px-5 pt-5 pb-5 sm:px-6 sm:pt-6"
      >
        {/* 1. What the reader typed. */}
        <div className="grid gap-1.5">
          <p className="text-xs text-stage-muted">Someone typed</p>
          <p
            lang={demo.lang}
            className="min-h-[2lh] font-serif text-2xl leading-snug sm:text-[1.75rem]"
          >
            <span className="sr-only">{demo.q}</span>
            <span aria-hidden>
              “{shownQuery}
              {phase === "typing" ? (
                <span className="ml-0.5 inline-block h-[0.9em] w-0.5 translate-y-[0.12em] animate-pulse bg-highlight" />
              ) : (
                "”"
              )}
            </span>
          </p>
        </div>

        {/* 2. How it was read. */}
        <div className="grid min-h-14 content-start gap-2" aria-label="How Shelfwise read it">
          {phase !== "typing" && (
            <>
              <p className={cn("text-xs text-stage-muted", enter)}>Shelfwise read it as</p>
              <ul className="flex flex-wrap gap-1.5">
                {strict.map((chip, i) => (
                  <li
                    key={`${index}-${chip.constraint}`}
                    className={cn(
                      "rounded-full bg-highlight px-2.5 py-1 text-xs font-semibold text-stage",
                      enter,
                    )}
                    style={stagger(i)}
                  >
                    {chip.label}
                    <span className="sr-only"> (always applied)</span>
                  </li>
                ))}
                {preferences.map((chip, i) => (
                  <li
                    key={`${index}-${chip.constraint}`}
                    className={cn(
                      "rounded-full border border-stage-muted/50 px-2.5 py-1 text-xs font-medium",
                      enter,
                    )}
                    style={stagger(strict.length + i)}
                  >
                    {chip.label}
                    <span className="sr-only"> (preference)</span>
                  </li>
                ))}
                {demo.chips.length === 0 && (
                  <li
                    className={cn(
                      "rounded-full border border-dashed border-stage-muted/50 px-2.5 py-1 text-xs",
                      enter,
                    )}
                  >
                    By meaning: no hard limits in this one
                  </li>
                )}
              </ul>
            </>
          )}
        </div>

        {/* 3. The books. */}
        <div className="grid gap-2">
          <p className="text-xs text-stage-muted">
            {phase === "done"
              ? `Top ${demo.books.length} of ${demo.total} books in stock`
              : "Searching the shelves…"}
          </p>
          <ol className="grid gap-1" aria-label="Top matches" aria-busy={phase !== "done"}>
            {phase === "done"
              ? demo.books.map((book, i) => (
                  <li key={`${index}-${book.id}`} className={enter} style={stagger(i + 1)}>
                    <DemoBook book={book} />
                  </li>
                ))
              : demo.books.map((book) => (
                  <li key={`skeleton-${book.id}`} aria-hidden className="flex gap-4 p-2">
                    <span className="aspect-[2/3] w-12 shrink-0 animate-pulse rounded-xs bg-stage-raised motion-reduce:animate-none" />
                    <span className="grid flex-1 content-center gap-2">
                      <span className="h-3.5 w-2/3 animate-pulse rounded-xs bg-stage-raised motion-reduce:animate-none" />
                      <span className="h-3 w-1/3 animate-pulse rounded-xs bg-stage-raised motion-reduce:animate-none" />
                    </span>
                  </li>
                ))}
          </ol>
        </div>

        <Link
          href={routes.search(demo.q)}
          className={cn(
            "group inline-flex items-center gap-2 justify-self-start rounded-sm text-sm font-medium text-highlight",
            "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-highlight",
          )}
        >
          See all {demo.total} matches
          <span
            aria-hidden
            className="transition-transform duration-(--motion-hover) ease-emphasis group-hover:translate-x-1"
          >
            →
          </span>
        </Link>
      </div>
    </div>
  );
}

function DemoBook({ book }: { book: Demo["books"][number] }) {
  const low = book.stock <= 3;
  return (
    <Link
      href={routes.book(book.slug)}
      className={cn(
        "group grid grid-cols-[3rem_1fr_auto] items-center gap-4 rounded-md p-2",
        "transition-colors duration-(--motion-hover) hover:bg-stage-raised",
        "focus-visible:outline-2 focus-visible:outline-highlight",
      )}
    >
      <span className="block transition-transform duration-(--motion-hover) ease-emphasis group-hover:-translate-y-0.5 group-hover:-rotate-2">
        <BookCover
          title={book.title}
          authorNames={book.authorNames}
          coverId={book.coverId}
          imageUrl={book.coverUrl}
          genreSlug={book.genreSlug}
          coverSize="M"
          sizes="48px"
        />
      </span>
      <span className="grid min-w-0 gap-0.5">
        <span className="truncate font-serif text-base leading-snug">{book.title}</span>
        <span className="truncate text-xs text-stage-muted">{book.authorNames}</span>
        {book.matchReasons.length > 0 && (
          <span className="mt-1 flex flex-wrap gap-1">
            {book.matchReasons.map((reason) => (
              <span
                key={reason}
                className="rounded-xs bg-stage-raised px-1.5 py-0.5 text-[0.6875rem] leading-tight text-stage-muted"
              >
                {reason}
              </span>
            ))}
          </span>
        )}
      </span>
      <span className="grid justify-items-end gap-0.5 text-right">
        <span className="font-serif text-base tabular-nums">{formatCents(book.priceCents)}</span>
        <span className={cn("text-[0.6875rem]", low ? "text-highlight" : "text-stage-muted")}>
          {low ? `Only ${book.stock} left` : "In stock"}
        </span>
      </span>
    </Link>
  );
}
