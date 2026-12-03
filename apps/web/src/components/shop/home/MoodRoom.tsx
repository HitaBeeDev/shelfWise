"use client";

import { type CSSProperties, type KeyboardEvent, useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { Arrow } from "./Arrow";
import type { Mood, MoodKey } from "./home-data";
import { ArrowLink } from "./SectionHead";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Each mood's room: a curated field and its type colour. Every pair passes AA for small
 * text (ink on lime 13.5:1, on periwinkle 7:1, on ochre 9.5:1, on parchment 13:1; paper
 * on midnight 13:1, on burgundy 9.9:1). Lime opens the section, as before.
 */
const ROOMS: Record<MoodKey, { bg: string; dark: boolean }> = {
  think: { bg: "#dce780", dark: false }, // acid lime
  night: { bg: "#202940", dark: true }, // midnight
  heart: { bg: "#6b2d39", dark: true }, // burgundy
  elsewhere: { bg: "#8c9ef0", dark: false }, // periwinkle
  challenge: { bg: "#e8b04b", dark: false }, // ochre
  past: { bg: "#ece2cb", dark: false }, // parchment
};

/** Fixed mood row height: the italic chosen mood and the plain others share it. */
const ROW = "3.5rem";

/**
 * ★ N° 04, "Read by mood": an interactive literary moodboard on its own bold field.
 *
 * Hierarchy, loudest first: the headline; the chosen mood (italic serif, 34px, with the
 * arrow); the featured book; the other moods (sentence case, medium, 22px, numbered,
 * on hairline rules); the two other books; prices and links. Masthead row and heading
 * share the other sections' grid (heading ~55%, note ~45%); below, the mood index takes
 * five columns and the moodboard seven.
 *
 * Choosing a mood (click, tap, ↑/↓, never hover) changes the room: the field and type
 * colour (480ms), the arrow glides to the new row (320ms), the two type layers of the old
 * and new rows cross-fade (out 120ms up 4px, in 200ms from 6px below; every row keeps
 * its height), and the books are unmasked in, 45ms apart, with the words rising after.
 * Every mood's books were found on the server, so nothing waits or races.
 *
 * The moodboard: one featured cover beside its title, author, genre and price, then the
 * mood's two other books, small; choosing one of those makes it the featured book (the
 * covers are masked in again, never overlapping). The book pages stay one click away
 * (the featured cover and title), and "All N books" runs the mood's full search.
 */
export function MoodRoom({ moods }: { moods: Mood[] }) {
  const t = useT();
  const id = useId();
  const [current, setCurrent] = useState(0);
  const [featured, setFeatured] = useState(0);
  const mood = moods[current] ?? moods[0]!;
  const room = ROOMS[mood.key];
  const books = mood.books;
  const lead = books[featured] ?? books[0]!;
  const others = books.filter((b) => b.id !== lead.id);

  const choose = (i: number) => {
    setCurrent(i);
    setFeatured(0);
  };
  const onKeyDown = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowDown" ? 1 : -1) + moods.length) % moods.length;
    choose(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };

  return (
    <section
      id="moods"
      aria-labelledby="moods-title"
      style={{ backgroundColor: room.bg }}
      className={cn(
        "transition-[background-color,color] duration-(--motion-layout) ease-page",
        room.dark ? "text-paper" : "text-ink",
      )}
    >
      <div className="mx-auto grid w-full max-w-shell gap-6 px-6 py-14 md:px-12 lg:gap-8 lg:py-16 xl:px-16">
        {/* Masthead row: the section's number and name on a rule. */}
        <div className="flex items-center gap-4 text-sm">
          <p data-scroll="fade" className="flex shrink-0 items-baseline gap-3">
            <span className="font-editorial text-base italic">Nº 04</span>
            <span aria-hidden>—</span>
            <span className="font-black tracking-[-0.01em] uppercase">{t("home.mood.kicker")}</span>
          </p>
          <span aria-hidden data-scroll="rule" className="h-0.5 flex-1 bg-current" />
        </div>

        <header className="grid gap-4 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:items-end lg:gap-x-[clamp(2rem,5vw,5rem)]">
          <h2
            id="moods-title"
            className="text-[clamp(2.25rem,0.9rem+3.1vw,4.25rem)] leading-[0.88] tracking-[-0.04em]"
          >
            <span data-scroll="mask" className="block overflow-hidden">
              <span className="block font-black uppercase">{t("home.mood.line1")}</span>
            </span>
            <span
              data-scroll="mask"
              data-scroll-delay={70}
              className="block overflow-hidden pr-[0.08em] pb-[0.14em]"
            >
              <em className="block font-editorial text-[1.06em] font-normal tracking-[0.005em] italic">
                {t("home.mood.line2")}?
              </em>
            </span>
          </h2>
          <p
            data-scroll="fade"
            data-scroll-delay={120}
            className="max-w-[30rem] text-lg leading-snug text-pretty lg:pb-3"
          >
            {t("home.mood.note")}
          </p>
        </header>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-5">
          {/* The mood index: hairline rules, numbered rows of one height; the chosen one
              in italic serif, the arrow travelling to it. */}
          <ul
            aria-label={t("home.mood.pick")}
            style={{ "--row": ROW } as CSSProperties}
            className="relative grid content-start border-t border-current/30 lg:col-span-5"
          >
            <span
              aria-hidden
              style={{ translate: `0 calc(${current} * var(--row))` }}
              className="pointer-events-none absolute top-0 right-0 grid h-(--row) place-items-center transition-[translate] duration-[320ms] ease-page"
            >
              <Arrow className="size-5" />
            </span>
            {moods.map((m, i) => {
              const on = i === current;
              const label = t(`mood.${m.key}.label`);
              return (
                <li
                  key={m.key}
                  data-scroll="slide"
                  data-scroll-delay={180 + i * 30}
                  className="group/mood border-b border-current/30 transition-[border-color] duration-(--motion-fast) ease-page hover:border-current/70"
                >
                  <button
                    id={`${id}-${i}`}
                    type="button"
                    aria-pressed={on}
                    onClick={() => choose(i)}
                    onKeyDown={(e) => onKeyDown(e, i)}
                    className="flex h-(--row) w-full items-center gap-4 pr-10 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
                  >
                    <span className="w-6 shrink-0 text-xs font-bold tabular-nums opacity-60">
                      {pad(i + 1)}
                    </span>
                    {/* Two type layers in one cell: plain sans at rest, italic serif when
                        chosen. They cross-fade; the row never changes height. */}
                    <span
                      className={cn(
                        "grid min-w-0 flex-1 items-center transition-[translate] duration-(--motion-fast) ease-page",
                        !on && "group-hover/mood:translate-x-1",
                      )}
                    >
                      <span
                        aria-hidden={on}
                        className={cn(
                          "col-start-1 row-start-1 truncate text-[clamp(1.125rem,0.9rem+0.5vw,1.375rem)] font-medium tracking-[-0.01em] transition-[opacity,translate] ease-page",
                          on
                            ? "-translate-y-1 opacity-0 duration-(--motion-exit)"
                            : "duration-(--motion-standard)",
                        )}
                      >
                        {label}
                      </span>
                      <span
                        aria-hidden={!on}
                        className={cn(
                          "col-start-1 row-start-1 truncate pb-[0.08em] font-editorial text-[clamp(1.375rem,0.9rem+1.4vw,2.125rem)] leading-none italic transition-[opacity,translate] ease-page",
                          on
                            ? "duration-(--motion-standard)"
                            : "translate-y-1.5 opacity-0 duration-(--motion-exit)",
                        )}
                      >
                        {label}
                      </span>
                    </span>
                    {/* A hint of the arrow on hover, for the rows not chosen. */}
                    {!on && (
                      <Arrow className="-mr-7 size-4 shrink-0 -translate-x-1 opacity-0 transition-[opacity,translate] duration-(--motion-fast) ease-page group-hover/mood:translate-x-0 group-hover/mood:opacity-50" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* The moodboard: the featured book with its details, then the mood's other two. */}
          <div
            aria-live="polite"
            className="grid content-start gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-8 lg:col-span-7"
          >
            <div data-scroll="art" data-scroll-delay={260} className="justify-self-start">
              <Link
                key={`${mood.key}-${lead.id}`}
                href={routes.book(lead.slug)}
                tabIndex={-1}
                aria-hidden
                className="group/lead relative block aspect-[2/3] h-[clamp(17rem,40dvh,22rem)] transition-[clip-path,translate] duration-[400ms] ease-page [clip-path:inset(-40px_-40px_-40px_-40px)] starting:translate-x-2.5 starting:[clip-path:inset(0_0_0_100%)]"
              >
                <span className="absolute inset-0 block origin-bottom transition-[translate,scale] duration-(--motion-standard) ease-page group-hover/lead:-translate-y-1 group-hover/lead:scale-[1.02] motion-reduce:scale-100!">
                  <BookCover
                    title={lead.title}
                    authorNames={lead.authorNames}
                    coverId={lead.coverId}
                    imageUrl={lead.coverUrl}
                    genreSlug={lead.genre.slug}
                    fit="contain"
                    sizes="(min-width: 1024px) 240px, 60vw"
                    className="absolute inset-0 aspect-auto h-full"
                  />
                </span>
              </Link>
            </div>

            <div className="grid min-w-0 content-between gap-6">
              {/* The featured book's words: rise in after the cover. Two lines are always
                  kept for the title and one for the author (full names on hover), so the
                  moodboard is the same height for every mood and book. */}
              <div key={`${mood.key}-${lead.id}-text`} className="grid content-start gap-1.5">
                {[
                  <p
                    key="genre"
                    className="text-xs font-bold tracking-[0.02em] uppercase opacity-75"
                  >
                    {lead.genre.name}
                  </p>,
                  <p
                    key="title"
                    className="line-clamp-2 min-h-[2.1em] text-[clamp(1.375rem,1rem+0.8vw,1.875rem)] leading-[1.05] font-extrabold tracking-[-0.025em] text-balance"
                  >
                    <Link
                      href={routes.book(lead.slug)}
                      title={lead.title}
                      className="rounded-xs decoration-2 underline-offset-[0.12em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
                    >
                      {lead.title}
                    </Link>
                  </p>,
                  <p key="author" title={lead.authorNames} className="line-clamp-1 text-base">
                    {lead.authorNames}
                  </p>,
                  <p key="price" className="pt-2 text-xl font-black tabular-nums">
                    {formatCents(lead.priceCents)}
                  </p>,
                ].map((node, k) => (
                  <div
                    key={k}
                    style={{ transitionDelay: `${160 + k * 25}ms` }}
                    className="transition-[opacity,translate] duration-(--motion-standard) ease-page starting:translate-y-2 starting:opacity-0"
                  >
                    {node}
                  </div>
                ))}
              </div>

              {/* The mood's other books: choose one to feature it here. */}
              <div className="grid gap-3 border-t border-current/30 pt-4">
                <p className="text-xs font-bold tracking-[0.02em] uppercase opacity-75">
                  {t("home.mood.more")}
                </p>
                <ul className="flex gap-4">
                  {others.map((book, k) => (
                    <li key={`${mood.key}-${book.id}`}>
                      <button
                        type="button"
                        aria-label={t("home.mood.show", { title: book.title })}
                        onClick={() => setFeatured(books.findIndex((b) => b.id === book.id))}
                        style={{ transitionDelay: `${45 * (k + 1)}ms` }}
                        className="group/other relative block aspect-[2/3] h-[clamp(6rem,13dvh,7.5rem)] rounded-xs transition-[clip-path,translate] duration-[400ms] ease-page [clip-path:inset(-40px_-40px_-40px_-40px)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current starting:translate-x-2.5 starting:[clip-path:inset(0_0_0_100%)]"
                      >
                        <span className="absolute inset-0 block origin-bottom transition-[translate,scale] duration-(--motion-standard) ease-page group-hover/other:-translate-y-1 group-hover/other:scale-[1.02] group-focus-visible/other:-translate-y-1 motion-reduce:scale-100!">
                          <BookCover
                            title={book.title}
                            authorNames={book.authorNames}
                            coverId={book.coverId}
                            imageUrl={book.coverUrl}
                            genreSlug={book.genre.slug}
                            fit="contain"
                            sizes="96px"
                            className="absolute inset-0 aspect-auto h-full"
                          />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <ArrowLink href={routes.search(mood.q)} size="sm" className="mt-2">
                  {t("home.mood.seeAll", { count: mood.total })}
                </ArrowLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
