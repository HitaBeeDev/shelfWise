"use client";

import type { ProductSummary } from "@shelfwise/shared";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { GenreName, Link, T } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { Arrow } from "../home/Arrow";

export interface MenuGenre {
  slug: string;
  name: string;
  bookCount: number;
}
export interface MenuGroup {
  slug: string;
  name: string;
  genres: MenuGenre[];
}

/** Hover must rest this long on a genre before the preview changes: no flicker. */
const INTENT_MS = 120;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

type State = "on" | "in" | "out" | "off";

/**
 * The preview's change, next to the component (React dedupes the <style>): the leaving
 * genre fades up 6px (110ms); the arriving name rises 8px (200ms), its covers are unmasked
 * upwards 35ms apart (300ms), the count and the way in follow (180ms). ~450ms in all.
 * The menu's own reveal also settles its three areas 35ms apart.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-gm-area] { transition: opacity 260ms ${EASE}, translate 260ms ${EASE}; transition-delay: calc(var(--k, 0) * 35ms); }
  @starting-style { [data-gm-area] { opacity: 0; translate: 0 -4px; } }
  [data-gm-prev][data-state="in"] [data-gm-title] { animation: gm-rise 200ms ${EASE} 60ms backwards; }
  [data-gm-prev][data-state="in"] [data-gm-cover] {
    animation: gm-cover 300ms ${EASE} backwards;
    animation-delay: calc(80ms + var(--k, 0) * 35ms);
  }
  [data-gm-prev][data-state="in"] [data-gm-foot] { animation: gm-foot 180ms ${EASE} 220ms backwards; }
  [data-gm-prev][data-state="out"] { animation: gm-out 110ms ${EASE} forwards; }
}
@keyframes gm-rise { from { opacity: 0; translate: 0 8px; } }
@keyframes gm-cover { from { clip-path: inset(100% 0 0 0); translate: 0 8px; } to { clip-path: inset(-20px); translate: 0 0; } }
@keyframes gm-foot { from { opacity: 0; translate: 0 4px; } }
@keyframes gm-out { to { opacity: 0; translate: 0 -6px; } }
`;

/**
 * ★ The Genres menu as a compact editorial directory: Fiction and Non-fiction as two
 * columns (italic serif headings on hairline rules, every genre with its real book count),
 * and on the right a lime preview of the genre under the pointer or focus: its name, up
 * to two real covers from it (best-selling, in stock), its count and the way in. The
 * previews were fetched with the menu on the server, so pointing at genres never makes
 * a request; a short hover intent keeps a pass across the list from flickering, and the
 * preview stays when the pointer moves into it. Clicking a genre goes to it as before.
 * Below 1024px the preview is left out and the two columns stay.
 */
export function GenresMenu({
  groups,
  previews,
}: {
  groups: MenuGroup[];
  previews: Record<string, ProductSummary[]>;
}) {
  const all = groups.flatMap((g) => g.genres);
  const [current, setCurrent] = useState(all[0]?.slug ?? "");
  const [leaving, setLeaving] = useState<string | null>(null);
  const [turned, setTurned] = useState(false);
  const intent = useRef<number | null>(null);
  const leave = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (intent.current) window.clearTimeout(intent.current);
      if (leave.current) window.clearTimeout(leave.current);
    },
    [],
  );

  const show = (slug: string) => {
    if (intent.current) window.clearTimeout(intent.current);
    intent.current = null;
    if (slug === current) return;
    if (leave.current) window.clearTimeout(leave.current);
    setLeaving(current);
    setCurrent(slug);
    setTurned(true);
    leave.current = window.setTimeout(() => setLeaving(null), 140);
  };
  const intend = (slug: string) => {
    if (intent.current) window.clearTimeout(intent.current);
    intent.current = window.setTimeout(() => show(slug), INTENT_MS);
  };
  const stateOf = (slug: string): State =>
    slug === current ? (turned ? "in" : "on") : slug === leaving ? "out" : "off";

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-[minmax(0,34fr)_minmax(0,30fr)_minmax(0,36fr)]">
      <style href="genres-menu" precedence="default">
        {CSS}
      </style>

      {groups.map((group, k) => (
        <div
          key={group.slug}
          data-gm-area=""
          style={{ "--k": k } as CSSProperties}
          // Leaving the list for the preview keeps the preview as it is.
          onPointerLeave={() => {
            if (intent.current) window.clearTimeout(intent.current);
          }}
          className="grid content-start gap-1 px-5 pt-5 pb-4"
        >
          <Link
            href={routes.genre(group.slug)}
            className="group/head mb-1 flex items-baseline justify-between gap-3 border-b border-ink/25 pb-2 font-editorial text-[clamp(1.625rem,1.2rem+0.8vw,2rem)] leading-none italic focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <GenreName slug={group.slug} name={group.name} />
            <Arrow className="size-3.5 -translate-x-1 opacity-0 transition-[opacity,translate] duration-(--motion-fast) ease-page group-hover/head:translate-x-0 group-hover/head:opacity-100 group-focus-visible/head:translate-x-0 group-focus-visible/head:opacity-100" />
          </Link>
          <ul className="grid">
            {group.genres.map((genre) => (
              <li key={genre.slug}>
                <Link
                  href={routes.genre(genre.slug)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") intend(genre.slug);
                  }}
                  onFocus={() => show(genre.slug)}
                  className="group/row relative flex h-9 items-center justify-between gap-4 px-2.5 text-[0.9375rem] text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                >
                  {/* The lime highlight draws in from the left; the row keeps its size. */}
                  <span
                    aria-hidden
                    className="absolute inset-0 origin-left scale-x-0 bg-lime transition-transform duration-(--motion-fast) ease-page group-hover/row:scale-x-100 group-focus-visible/row:scale-x-100"
                  />
                  <span className="relative truncate transition-[translate] duration-(--motion-fast) ease-page group-hover/row:translate-x-1 group-focus-visible/row:translate-x-1">
                    <GenreName slug={genre.slug} name={genre.name} />
                  </span>
                  <span className="relative text-xs text-ink-muted tabular-nums group-hover/row:text-[#171714]">
                    {genre.bookCount}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {/* The preview: one genre at a time, all rendered stacked so its size never moves. */}
      <div
        data-gm-area=""
        style={{ "--k": 2 } as CSSProperties}
        className="relative hidden bg-lime text-[#171714] lg:grid"
      >
        {all.map((genre) => {
          const state = stateOf(genre.slug);
          const books = previews[genre.slug] ?? [];
          return (
            <div
              key={genre.slug}
              data-gm-prev=""
              data-state={state}
              {...(state === "on" || state === "in" ? {} : { "aria-hidden": true, inert: true })}
              className={cn(
                "col-start-1 row-start-1 grid content-between gap-4 p-5",
                state === "off" && "invisible",
              )}
            >
              <p
                data-gm-title=""
                className="font-editorial text-[clamp(1.625rem,1.2rem+0.8vw,2.125rem)] leading-[0.95] text-balance italic"
              >
                <GenreName slug={genre.slug} name={genre.name} />
              </p>
              {books.length > 0 ? (
                <div className="flex h-[9.5rem] items-end gap-3">
                  {books.map((book, k) => (
                    <span
                      key={book.id}
                      data-gm-cover=""
                      style={{ "--k": k } as CSSProperties}
                      className="relative block aspect-[2/3] h-full"
                    >
                      <BookCover
                        title={book.title}
                        authorNames={book.authorNames}
                        coverId={book.coverId}
                        imageUrl={book.coverUrl}
                        genreSlug={book.genre.slug}
                        fit="contain"
                        coverSize="M"
                        sizes="96px"
                        className="absolute inset-0 aspect-auto h-full"
                      />
                    </span>
                  ))}
                </div>
              ) : (
                // No covers to show: the genre's name carries the panel.
                <div className="h-[9.5rem]" />
              )}
              <div data-gm-foot="" className="grid gap-2 border-t border-[#171714]/30 pt-3">
                <p className="text-xs font-semibold tabular-nums">
                  {genre.bookCount === 1 ? (
                    <T k="books.count.one" />
                  ) : (
                    <T k="books.count.other" vars={{ count: genre.bookCount }} />
                  )}
                </p>
                <Link
                  href={routes.genre(genre.slug)}
                  className="group/go inline-flex items-center gap-2 justify-self-start text-[0.8125rem] font-bold tracking-[0.02em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714]"
                >
                  <T k="nav.genres.explore" />
                  <span className="sr-only">
                    {": "}
                    <GenreName slug={genre.slug} name={genre.name} />
                  </span>
                  <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/go:translate-x-1" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* The way to everything, as a compact black bar across the menu's foot. */}
      <Link
        href={routes.books()}
        className="group/all flex items-center justify-between gap-4 border-t border-ink/15 bg-[#171714] px-5 py-3 text-[0.8125rem] font-bold tracking-[0.02em] text-[#f3f0e7] uppercase transition-colors duration-(--motion-fast) hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime sm:col-span-2 lg:col-span-3"
      >
        <T k="home.edit.all" />
        <Arrow className="size-4 text-lime transition-[translate] duration-(--motion-fast) ease-page group-hover/all:translate-x-1" />
      </Link>
    </div>
  );
}
