"use client";

import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { Link, T, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { Arrow } from "./Arrow";
import type { Pick } from "./home-data";
import { ArrowLink } from "./SectionHead";

const pad = (n: number) => String(n).padStart(2, "0");
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Each pick is its own art-directed page: a curated, bold field, always with ink type
 * (all 7:1 or more with #171714, so the small text and the controls stay AA throughout a
 * colour change). The first is the section's own periwinkle (the cobalt of the dark
 * islands); then ochre, terracotta, olive, rose and sea green. Picked, never random.
 */
const PAGES = ["#8c9ef0", "#e8b04b", "#e58a68", "#a8b96a", "#ec9fb4", "#7cc4be"] as const;

/** How long a page that is leaving stays on screen (its exit is 120–180ms). */
const LEAVE_MS = 220;

type State = "on" | "in" | "out" | "off";

/**
 * The page turn, next to the component (React dedupes the <style>). The leaving cover
 * slides 16px back and is masked away (180ms); the arriving one is wiped in from the
 * side it travels from, 18px, after 100ms (400ms). The leaving words fade up 6px
 * (120ms); the arriving ones rise 8px in three groups, 30ms apart, from 160ms. All of it
 * within ~600ms, mirrored when going back. Nothing plays on load ("on": the scroll
 * entrance in HomeMotion does that) and nothing moves with reduced motion.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-club-cover][data-state="in"] { animation: club-in-next 400ms ${EASE} 100ms backwards; }
  [data-club][data-dir="prev"] [data-club-cover][data-state="in"] { animation-name: club-in-prev; }
  [data-club-cover][data-state="out"] { animation: club-out-next 180ms ${EASE} forwards; }
  [data-club][data-dir="prev"] [data-club-cover][data-state="out"] { animation-name: club-out-prev; }
  [data-club-info][data-state="in"] [data-club-item] {
    animation: club-item 200ms ${EASE} backwards;
    animation-delay: calc(160ms + var(--k, 0) * 30ms);
  }
  [data-club-info][data-state="out"] { animation: club-info-out 120ms ${EASE} forwards; }
}
@keyframes club-in-next {
  from { opacity: 0; translate: 18px 0; clip-path: inset(0 100% 0 0); }
  to { opacity: 1; translate: 0 0; clip-path: inset(0 0 0 0); }
}
@keyframes club-in-prev {
  from { opacity: 0; translate: -18px 0; clip-path: inset(0 0 0 100%); }
  to { opacity: 1; translate: 0 0; clip-path: inset(0 0 0 0); }
}
@keyframes club-out-next { to { opacity: 0; translate: -16px 0; clip-path: inset(0 100% 0 0); } }
@keyframes club-out-prev { to { opacity: 0; translate: 16px 0; clip-path: inset(0 0 0 100%); } }
@keyframes club-item { from { opacity: 0; translate: 0 8px; } }
@keyframes club-info-out { to { opacity: 0; translate: 0 -6px; } }
`;

/** Layers that are not the current page: hidden, out of the tab order, not read out. */
const quiet = (state: State) =>
  state === "off" || state === "out" ? { "aria-hidden": true as const, inert: true } : {};

/**
 * ★ N° 03, "The Shelfwise book club": a full-width magazine spread in its own bold colour.
 * On the left, the section's headline in the first screen's voice (two heavy lines and
 * an italic one, "BOOKS THAT / START AN / argument."), a line on the club, a thin rule and
 * the chosen book: label, title in the italic serif, author, the reading group's own line,
 * price, the lime "Add to cart →" and the way to the whole list. On the right, one cover,
 * exhibited large, with the outlined section number behind it and, under it, the page
 * controls: "01 / 06", one mark per book, previous and next.
 *
 * Choosing another book turns the page: the whole spread changes together (cover, words,
 * price, button, index and the page's colour, 480ms), never two covers at once. All the
 * picks' words and covers are rendered stacked in the same two cells, so the section's
 * height is the tallest page's and never moves, and each Add to cart belongs to its own
 * book. Nothing rotates by itself. A polite live region names the new book.
 */
export function BookClub({
  picks,
  collectionHref,
  collectionCount,
}: {
  picks: Pick[];
  collectionHref: string;
  collectionCount: number;
}) {
  const t = useT();
  const total = picks.length;
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [turned, setTurned] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const go = (n: number, direction: "next" | "prev") => {
    const next = (n + total) % total;
    if (next === index) return;
    if (timer.current) window.clearTimeout(timer.current);
    setDir(direction);
    setLeaving(index);
    setIndex(next);
    setTurned(true);
    timer.current = window.setTimeout(() => setLeaving(null), LEAVE_MS);
  };
  const stateOf = (i: number): State =>
    i === index ? (turned ? "in" : "on") : i === leaving ? "out" : "off";

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(index + 1, "next");
    else if (e.key === "ArrowLeft") go(index - 1, "prev");
    else return;
    e.preventDefault();
  };

  const current = picks[index]!;

  return (
    <section
      aria-labelledby="feature-title"
      data-club=""
      data-dir={dir}
      style={{ backgroundColor: PAGES[index % PAGES.length] }}
      className="relative overflow-hidden text-ink transition-[background-color] duration-(--motion-layout) ease-page"
    >
      <style href="book-club" precedence="default">
        {CSS}
      </style>

      <div className="relative mx-auto grid w-full max-w-shell gap-8 px-6 py-14 md:px-12 lg:gap-10 lg:py-16 xl:px-16">
        {/* Masthead row: the section's number and name on a rule, as in N° 01 and N° 02. */}
        <div className="flex items-center gap-4 text-sm">
          <p data-scroll="fade" className="flex shrink-0 items-baseline gap-3">
            <span className="font-editorial text-base italic">Nº 03</span>
            <span aria-hidden>—</span>
            <span className="font-black tracking-[-0.01em] uppercase">
              <T k="home.club.kicker" />
            </span>
          </p>
          <span aria-hidden data-scroll="rule" className="h-0.5 flex-1 bg-ink" />
        </div>

        {/* Three pieces on one grid. Phones read them in order (headline, the exhibit
            with its controls, the chosen book); from 1024px the headline and the book
            stack on the left seven columns and the exhibit takes the right five. */}
        <div className="grid gap-x-5 gap-y-8 lg:grid-cols-12 lg:gap-y-7">
          <div className="grid gap-4 lg:col-span-7 lg:row-start-1 lg:self-end">
            <h2
              id="feature-title"
              className="text-[clamp(2.75rem,1.2rem+4.2vw,5rem)] leading-[0.86] tracking-[-0.045em]"
            >
              {(["home.club.line1", "home.club.line2"] as const).map((k, i) => (
                <span
                  key={k}
                  data-scroll="mask"
                  data-scroll-delay={i * 60}
                  // Headroom inside the mask for German capitals' umlauts (BÜCHER),
                  // taken back with a negative margin so the lines don't move.
                  className="-mt-[0.14em] block overflow-hidden pt-[0.14em]"
                >
                  <span className="block font-black uppercase">
                    <T k={k} />
                  </span>
                </span>
              ))}
              <span
                data-scroll="mask"
                data-scroll-delay={120}
                className="-mt-[0.04em] block overflow-hidden pr-[0.08em] pb-[0.14em]"
              >
                <em className="block font-editorial text-[1.08em] font-normal tracking-[0.005em] italic">
                  <T k="home.club.line3" />
                  <span className="text-vermilion">.</span>
                </em>
              </span>
            </h2>
            <p
              data-scroll="fade"
              data-scroll-delay={160}
              className="max-w-md text-lg leading-snug text-pretty"
            >
              <T k="home.club.note" vars={{ count: collectionCount }} />
            </p>
          </div>

          {/* The exhibit: one cover, the outlined number behind it, the page controls. */}
          <div className="relative grid justify-items-center gap-5 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-center">
            <span
              aria-hidden
              data-scroll="glow"
              className="pointer-events-none absolute -top-[0.12em] right-[-0.06em] text-[clamp(11rem,5rem+16vw,24rem)] leading-none font-black tracking-[-0.06em] text-transparent select-none [-webkit-text-stroke:2px_rgb(23_23_20/0.16)]"
            >
              03
            </span>

            <div data-scroll="lift" data-scroll-delay={120} className="relative w-full">
              <div className="group/cover relative mx-auto aspect-[2/3] w-[min(72%,22rem)] lg:w-[min(100%,calc(min(56dvh,33rem)/1.5))]">
                {picks.map(({ book }, i) => {
                  const state = stateOf(i);
                  return (
                    <div
                      key={book.id}
                      data-club-cover=""
                      data-state={state}
                      {...quiet(state)}
                      className={cn("absolute inset-0", state === "off" && "invisible")}
                    >
                      <Link
                        href={routes.book(book.slug)}
                        tabIndex={-1}
                        aria-hidden
                        className="absolute inset-0 block origin-bottom transition-[translate,scale] duration-[250ms] ease-page group-hover/cover:-translate-y-1 group-hover/cover:scale-[1.015] motion-reduce:scale-100!"
                      >
                        <BookCover
                          title={book.title}
                          authorNames={book.authorNames}
                          coverId={book.coverId}
                          imageUrl={book.coverUrl}
                          genreSlug={book.genre.slug}
                          fit="contain"
                          sizes="(min-width: 1024px) 360px, 72vw"
                          className="absolute inset-0 aspect-auto h-full [&_img]:drop-shadow-[0_2px_3px_rgb(0_0_0/0.25),0_28px_40px_rgb(0_0_0/0.28)]"
                        />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Page controls: where you are, one mark per book, previous and next. */}
            <div
              role="group"
              aria-label={t("home.club.label")}
              onKeyDown={onKeyDown}
              className="flex w-full items-center justify-between gap-3 sm:w-[min(72%,22rem)] lg:w-[min(100%,calc(min(56dvh,33rem)/1.5))]"
            >
              <span
                aria-hidden
                className="relative grid h-5 shrink-0 overflow-hidden text-sm font-black whitespace-nowrap tabular-nums"
              >
                <span className="flex">
                  <span className="relative inline-grid w-[2ch]">
                    {leaving !== null && (
                      <span
                        key={`out-${leaving}-${index}`}
                        className="col-start-1 row-start-1 -translate-y-2 opacity-0 transition-[translate,opacity] duration-200 ease-page starting:translate-y-0 starting:opacity-100"
                      >
                        {pad(leaving + 1)}
                      </span>
                    )}
                    <span
                      key={index}
                      className={cn(
                        "col-start-1 row-start-1",
                        turned &&
                          "transition-[translate,opacity] duration-200 ease-page starting:translate-y-2 starting:opacity-0",
                      )}
                    >
                      {pad(index + 1)}
                    </span>
                  </span>
                  <span className="opacity-60">&nbsp;/ {pad(total)}</span>
                </span>
              </span>

              <span className="flex items-center gap-1.5">
                {picks.map(({ book }, i) => (
                  <button
                    key={book.id}
                    type="button"
                    aria-label={t("home.club.goto", { n: i + 1, title: book.title })}
                    aria-current={i === index ? "true" : undefined}
                    onClick={() => go(i, i > index ? "next" : "prev")}
                    className="group/mark grid h-6 w-5 place-items-center focus-visible:outline-2 focus-visible:outline-ink"
                  >
                    <span
                      className={cn(
                        "h-1 w-full origin-left bg-ink transition-[opacity,scale] duration-200 ease-page",
                        i === index
                          ? "opacity-100"
                          : "scale-x-75 opacity-30 group-hover/mark:opacity-60",
                      )}
                    />
                  </button>
                ))}
              </span>

              <span className="flex gap-2">
                {(["prev", "next"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-label={t(d === "prev" ? "home.club.prev" : "home.club.next")}
                    onClick={() => go(index + (d === "prev" ? -1 : 1), d)}
                    className="group/step grid size-10 place-items-center rounded-full border-2 border-ink transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <Arrow
                      direction={d === "prev" ? "left" : "right"}
                      className={cn(
                        "size-4 transition-[translate] duration-(--motion-fast) ease-page",
                        d === "prev"
                          ? "group-hover/step:-translate-x-1"
                          : "group-hover/step:translate-x-1",
                      )}
                    />
                  </button>
                ))}
              </span>
            </div>
          </div>

          {/* The chosen book. Every pick is here, stacked in one cell; only the current
              one is visible and reachable. */}
          <div
            data-scroll="fade"
            data-scroll-delay={220}
            className="grid border-t-2 border-ink pt-5 lg:col-span-7 lg:row-start-2 lg:self-start"
          >
            {picks.map(({ book, note }, i) => {
              const state = stateOf(i);
              return (
                <div
                  key={book.id}
                  data-club-info=""
                  data-state={state}
                  {...quiet(state)}
                  className={cn(
                    "col-start-1 row-start-1 grid content-start gap-5",
                    state === "off" && "invisible",
                  )}
                >
                  <div
                    data-club-item=""
                    style={{ "--k": 0 } as CSSProperties}
                    className="grid gap-1.5"
                  >
                    <p className="text-xs font-bold tracking-[0.02em] uppercase">
                      <T k="home.club.pick" vars={{ n: pad(i + 1), total: pad(total) }} />
                    </p>
                    <p className="line-clamp-2 font-editorial text-[clamp(2rem,1.4rem+1.6vw,3rem)] leading-[0.98] text-balance italic">
                      <Link
                        href={routes.book(book.slug)}
                        className="rounded-xs decoration-2 underline-offset-[0.12em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
                      >
                        {book.title}
                      </Link>
                    </p>
                    <p className="font-semibold">{book.authorNames}</p>
                  </div>
                  <blockquote
                    data-club-item=""
                    style={{ "--k": 1 } as CSSProperties}
                    className="line-clamp-3 max-w-xl border-l-2 border-ink pl-4 text-lg leading-snug text-pretty"
                  >
                    {note}
                  </blockquote>
                  <div
                    data-club-item=""
                    style={{ "--k": 2 } as CSSProperties}
                    className="flex flex-wrap items-center gap-x-6 gap-y-4"
                  >
                    <span className="text-[1.75rem] leading-none font-black tracking-[-0.02em] tabular-nums">
                      {formatCents(book.priceCents)}
                    </span>
                    <QuickAddButton
                      book={book}
                      withArrow
                      className="h-12 min-w-[13rem] rounded-none border-2 border-ink bg-lime px-5 text-[0.8125rem] font-bold tracking-[0.02em] whitespace-nowrap text-ink uppercase hover:border-ink hover:bg-[color-mix(in_srgb,var(--color-lime),black_8%)] focus-visible:outline-ink"
                    />
                    <ArrowLink href={collectionHref}>
                      <T k="home.feature.all" vars={{ count: collectionCount }} />
                    </ArrowLink>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {turned
          ? t("home.club.now", {
              n: index + 1,
              total,
              title: current.book.title,
              author: current.book.authorNames,
            })
          : ""}
      </p>
    </section>
  );
}
