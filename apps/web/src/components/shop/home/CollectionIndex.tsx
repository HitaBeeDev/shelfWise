"use client";

import type { Collection, ProductSummary } from "@shelfwise/shared";
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { Link, T, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { Arrow } from "./Arrow";

export interface IndexEntry {
  slug: string;
  kind: Collection["kind"];
  title: string;
  description: string | null;
  href: string;
  count: number;
  books: ProductSummary[];
}

const pad = (n: number) => String(n).padStart(2, "0");
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** How long a collection that is leaving stays on screen (its exit is 140–160ms). */
const LEAVE_MS = 200;

type State = "on" | "in" | "out" | "off";

/**
 * The page turn, next to the component (React dedupes the <style>): the leaving words
 * fade up 8px (140ms) and its covers slip 12px back behind a mask (160ms); the number
 * rolls out upwards and the next rolls in from below (250ms, from 100ms); the arriving
 * covers are wiped in from the side they travel from, 14px, 35ms apart (350ms, from
 * 160ms); the arriving words rise 10px, 35ms apart (220ms, from 180ms). ~600ms in all,
 * mirrored going back. Nothing plays on load ("on") and nothing moves with reduced motion.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-col-num][data-state="in"] { animation: col-num-in 250ms ${EASE} 100ms backwards; }
  [data-col-num][data-state="out"] { animation: col-num-out 250ms ${EASE} forwards; }
  [data-col-info][data-state="in"] [data-col-item] {
    animation: col-item 220ms ${EASE} backwards;
    animation-delay: calc(180ms + var(--k, 0) * 35ms);
  }
  [data-col-info][data-state="out"] { animation: col-info-out 140ms ${EASE} forwards; }
  [data-col-art][data-state="in"] [data-col-cover] {
    animation: col-in-next 350ms ${EASE} backwards;
    animation-delay: calc(160ms + var(--k, 0) * 35ms);
  }
  [data-col][data-dir="prev"] [data-col-art][data-state="in"] [data-col-cover] { animation-name: col-in-prev; }
  [data-col-art][data-state="out"] { animation: col-out-next 160ms ${EASE} forwards; }
  [data-col][data-dir="prev"] [data-col-art][data-state="out"] { animation-name: col-out-prev; }
}
@keyframes col-num-in { from { translate: 0 100%; } }
@keyframes col-num-out { to { translate: 0 -100%; } }
@keyframes col-item { from { opacity: 0; translate: 0 10px; } }
@keyframes col-info-out { to { opacity: 0; translate: 0 -8px; } }
@keyframes col-in-next {
  from { opacity: 0; translate: 14px 0; clip-path: inset(0 100% 0 0); }
  to { opacity: 1; translate: 0 0; clip-path: inset(-40px); }
}
@keyframes col-in-prev {
  from { opacity: 0; translate: -14px 0; clip-path: inset(0 0 0 100%); }
  to { opacity: 1; translate: 0 0; clip-path: inset(-40px); }
}
@keyframes col-out-next { to { opacity: 0; translate: -12px 0; clip-path: inset(0 100% 0 0); } }
@keyframes col-out-prev { to { opacity: 0; translate: 12px 0; clip-path: inset(0 0 0 100%); } }
`;

/** Layers that are not the current collection: hidden, out of the tab order, not read. */
const quiet = (state: State) =>
  state === "off" || state === "out" ? { "aria-hidden": true as const, inert: true } : {};

/**
 * ★ The collections as one dark editorial spread, paged rather than stacked.
 *
 * On rich black with paper type and lime accents: on the left (about a third) the
 * collection's number in heavy lime, its kind, its title in the italic serif, its line,
 * and the lime "Explore collection · N books →"; under them the page controls ("01 / 03",
 * a mark per collection, previous / next). On the right (two thirds) its books, whole
 * covers standing on one line, each with its title under it, each a link to the book.
 *
 * Every collection's words, number and covers are rendered stacked in their cells, so
 * the spread's height is the tallest collection's and never moves; only the current one
 * is visible and reachable, so each link always goes where it says. Changing collection
 * (buttons, marks, ←/→) turns the page (see CSS above); nothing rotates by itself; a
 * polite live region names the new collection.
 */
export function CollectionIndex({ collections }: { collections: IndexEntry[] }) {
  const t = useT();
  const total = collections.length;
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
  const current = collections[index]!;

  return (
    <div data-col="" data-dir={dir} className="bg-ink text-paper">
      <style href="collection-index" precedence="default">
        {CSS}
      </style>
      <div className="mx-auto grid w-full max-w-shell gap-x-5 gap-y-10 px-6 py-10 md:px-12 lg:grid-cols-12 lg:py-12 xl:px-16">
        {/* The words: number, kind, title, line, the way in; then the page controls. */}
        <div className="grid content-between gap-8 lg:col-span-4">
          <div className="grid content-start gap-5">
            {/* The number, rolled through a fixed mask. */}
            <div
              data-scroll="mask"
              aria-hidden
              className="relative grid h-[clamp(3rem,2.2rem+1.6vw,4rem)] overflow-hidden"
            >
              <span className="relative grid">
                {collections.map((c, i) => {
                  const state = stateOf(i);
                  return (
                    <span
                      key={c.slug}
                      data-col-num=""
                      data-state={state}
                      className={cn(
                        "col-start-1 row-start-1 text-[clamp(3rem,2.2rem+1.6vw,4rem)] leading-none font-black tracking-[-0.05em] text-lime tabular-nums",
                        state === "off" && "invisible",
                      )}
                    >
                      {pad(i + 1)}
                    </span>
                  );
                })}
              </span>
            </div>

            <div data-scroll="fade" data-scroll-delay={80} className="grid">
              {collections.map((c, i) => {
                const state = stateOf(i);
                return (
                  <div
                    key={c.slug}
                    data-col-info=""
                    data-state={state}
                    {...quiet(state)}
                    className={cn(
                      "col-start-1 row-start-1 grid content-start gap-4",
                      state === "off" && "invisible",
                    )}
                  >
                    <div
                      data-col-item=""
                      style={{ "--k": 0 } as CSSProperties}
                      className="grid gap-2"
                    >
                      <p className="text-xs font-bold tracking-[0.02em] text-lime uppercase">
                        <T k={`collection.kind.${c.kind}`} />
                      </p>
                      <h3 className="font-editorial text-[clamp(2.5rem,1.6rem+2.2vw,4.25rem)] leading-[0.92] tracking-[-0.01em] text-balance italic">
                        {c.title}
                      </h3>
                    </div>
                    {c.description && (
                      <p
                        data-col-item=""
                        style={{ "--k": 1 } as CSSProperties}
                        className="max-w-sm text-base leading-snug text-pretty text-paper/80"
                      >
                        {c.description}
                      </p>
                    )}
                    <div data-col-item="" style={{ "--k": 2 } as CSSProperties} className="pt-1">
                      <Link
                        href={c.href}
                        className="group/go inline-flex h-12 items-center gap-2 border-2 border-lime bg-lime px-5 text-[0.8125rem] font-bold tracking-[0.02em] text-ink uppercase transition-[background-color,border-color,scale] duration-(--motion-fast) ease-page hover:border-[color-mix(in_srgb,var(--color-lime),white_18%)] hover:bg-[color-mix(in_srgb,var(--color-lime),white_18%)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:scale-[0.985] active:duration-(--motion-instant)"
                      >
                        <T k="home.collections.explore" vars={{ count: c.count }} />
                        <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/go:translate-x-(--hover-nudge)" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {total > 1 && (
            <div
              role="group"
              aria-label={t("home.collections.label")}
              onKeyDown={onKeyDown}
              className="flex items-center gap-4 border-t border-paper/25 pt-4"
            >
              <span aria-hidden className="text-sm font-black whitespace-nowrap tabular-nums">
                {pad(index + 1)}
                <span className="opacity-60"> / {pad(total)}</span>
              </span>
              <span className="flex flex-1 items-center gap-1.5">
                {collections.map((c, i) => (
                  <button
                    key={c.slug}
                    type="button"
                    aria-label={t("home.collections.goto", { n: i + 1, title: c.title })}
                    aria-current={i === index ? "true" : undefined}
                    onClick={() => go(i, i > index ? "next" : "prev")}
                    className="group/mark grid h-6 w-6 place-items-center focus-visible:outline-2 focus-visible:outline-lime"
                  >
                    <span
                      className={cn(
                        "h-1 w-full bg-current transition-[opacity,background-color] duration-[220ms] ease-page",
                        i === index
                          ? "bg-lime opacity-100"
                          : "opacity-30 group-hover/mark:opacity-60",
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
                    aria-label={t(d === "prev" ? "home.collections.prev" : "home.collections.next")}
                    onClick={() => go(index + (d === "prev" ? -1 : 1), d)}
                    className="group/step grid size-10 place-items-center rounded-full border-2 border-paper transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                  >
                    <Arrow
                      direction={d === "prev" ? "left" : "right"}
                      className={cn(
                        "size-4 transition-[translate] duration-(--motion-fast) ease-page",
                        d === "prev"
                          ? "group-hover/step:-translate-x-[3px]"
                          : "group-hover/step:translate-x-[3px]",
                      )}
                    />
                  </button>
                ))}
              </span>
            </div>
          )}
        </div>

        {/* The books: whole covers on one line, each with its title under it. */}
        <div className="grid min-w-0 items-end lg:col-span-8">
          {collections.map((c, i) => {
            const state = stateOf(i);
            return (
              <ul
                key={c.slug}
                data-col-art=""
                data-state={state}
                {...quiet(state)}
                className={cn(
                  "col-start-1 row-start-1 flex min-w-0 [scrollbar-width:none] items-end gap-[clamp(0.75rem,1.6vw,1.5rem)] overflow-x-auto pb-1 lg:justify-end lg:overflow-visible [&::-webkit-scrollbar]:hidden",
                  state === "off" && "invisible",
                )}
              >
                {c.books.map((book, k) => (
                  <li
                    key={book.id}
                    data-col-cover=""
                    style={{ "--k": k } as CSSProperties}
                    className="grid w-[clamp(8.5rem,26vw,11rem)] shrink-0 content-end gap-3 lg:w-[min(calc(min(44dvh,22rem)/1.5),calc((100%_-_4.5rem)/4))]"
                  >
                    <span data-scroll="art" data-scroll-delay={160 + k * 45} className="block">
                      <Link
                        href={routes.book(book.slug)}
                        className="group/cover block rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
                      >
                        <span className="block origin-bottom transition-[translate,scale,filter] duration-(--motion-standard) ease-page group-hover/cover:-translate-y-[5px] group-hover/cover:scale-[1.02] group-hover/cover:drop-shadow-[0_18px_24px_rgb(0_0_0/0.45)] group-focus-visible/cover:-translate-y-[5px] motion-reduce:scale-100!">
                          <BookCover
                            title={book.title}
                            authorNames={book.authorNames}
                            coverId={book.coverId}
                            imageUrl={book.coverUrl}
                            genreSlug={book.genre.slug}
                            fit="contain"
                            sizes="(min-width: 1024px) 220px, 30vw"
                          />
                        </span>
                        <span className="mt-3 block text-sm leading-tight">
                          <span className="line-clamp-1 font-bold underline decoration-transparent underline-offset-2 transition-[text-decoration-color] duration-(--motion-fast) group-hover/cover:decoration-current">
                            {book.title}
                          </span>
                          <span className="line-clamp-1 text-paper/70">{book.authorNames}</span>
                        </span>
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
            );
          })}
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {turned ? t("home.collections.now", { n: index + 1, total, title: current.title }) : ""}
      </p>
    </div>
  );
}
