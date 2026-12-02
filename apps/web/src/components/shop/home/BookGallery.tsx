"use client";

import { type CSSProperties, type MouseEvent, useEffect, useRef, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { Arrow } from "./Arrow";
import type { Tone } from "./gallery-tones";
import type { Pick } from "./home-data";

const pad = (n: number) => String(n).padStart(2, "0");

/** Hover must rest this long on a panel before it opens: crossing the row changes nothing. */
const HOVER_INTENT_MS = 140;
/** The expanding gallery is a desktop layout; below this it is a swipe row. */
const WIDE = "(min-width: 1024px)";
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";
/**
 * The open panel's share of the row against 1 for each closed one. With five closed
 * panels this gives it ~38% of the gallery: room for a whole cover on the left 40% and a
 * details column of at least ~13rem (1280px wide), whichever book is chosen.
 */
const OPEN_GROW = 3.1;

/**
 * ★ The signature gallery, "The Shelfwise Edit": six booksellers' picks, each in its own
 * panel and colour environment (gallery-tones), side by side, never overlapping, filling
 * the height the first screen leaves it.
 *
 * Geometry: the cover's frame is absolutely positioned and animates its edges, so the
 * artwork (contained, never cropped, bottom-aligned) resizes continuously as a panel
 * opens or closes; nothing flips layout mid-transition. At rest every panel keeps the
 * same two-line title area under the cover, so all covers stand on one baseline.
 *
 * Motion when the choice changes: the panels' widths trade (flex-grow, 450ms), the fields
 * cross-fade between soft and deep (300ms), the cover frames glide (400ms), the vermilion
 * bar draws across, and the details are wiped in from the left (220ms, after 120ms).
 *
 * Input: hover opens a panel after a short rest; click or tap anywhere on a closed panel,
 * or focus, opens it at once (a first click on its cover opens the panel, not the book).
 * Nothing changes by itself. Below 1024px: a swipe row, every panel open.
 */
export function BookGallery({ picks }: { picks: (Pick & { tone: Tone })[] }) {
  const t = useT();
  const [active, setActive] = useState(0);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const cancel = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };
  const choose = (i: number) => {
    cancel();
    setActive(i);
  };
  const intend = (i: number) => {
    cancel();
    timer.current = window.setTimeout(() => setActive(i), HOVER_INTENT_MS);
  };
  /** A first click on a closed panel's cover opens the panel instead of leaving. */
  const openFirst = (e: MouseEvent, i: number) => {
    if (i === active || !window.matchMedia(WIDE).matches) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    choose(i);
  };

  return (
    <ul
      aria-label={t("home.gallery.label")}
      onPointerLeave={cancel}
      // ←/→ (and Home/End) move between the panels' covers; focus opens the panel.
      onKeyDown={(e) => {
        const keys: Record<string, number> = {
          ArrowRight: active + 1,
          ArrowLeft: active - 1,
          Home: 0,
          End: picks.length - 1,
        };
        if (!(e.key in keys) || (e.target as HTMLElement).closest("button")) return;
        const next = Math.max(0, Math.min(picks.length - 1, keys[e.key]!));
        e.preventDefault();
        e.currentTarget
          .querySelectorAll<HTMLElement>("[data-cover]")
          [next]?.focus({ preventScroll: window.matchMedia(WIDE).matches });
      }}
      className={cn(
        "-mx-6 flex snap-x snap-mandatory [scrollbar-width:none] gap-2 overflow-x-auto px-6 pb-1 md:-mx-12 md:px-12 [&::-webkit-scrollbar]:hidden",
        "lg:mx-0 lg:h-full lg:overflow-visible lg:px-0 lg:pb-0",
      )}
    >
      {picks.map(({ book, note, tone }, i) => {
        const on = i === active;
        return (
          <li
            key={book.id}
            data-panel=""
            data-open={on || undefined}
            style={
              {
                "--i": i,
                "--soft": tone.soft,
                "--deep": tone.deep,
                flexGrow: on ? OPEN_GROW : 1,
              } as CSSProperties
            }
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") intend(i);
            }}
            onFocus={() => choose(i)}
            // The whole closed panel is a target; inside the open one, links and buttons act.
            onClick={() => {
              if (!on && window.matchMedia(WIDE).matches) choose(i);
            }}
            className={cn(
              "group/panel relative flex h-[25rem] w-[84vw] max-w-[27rem] shrink-0 snap-start flex-col overflow-hidden sm:h-[26rem]",
              "lg:h-auto lg:w-auto lg:max-w-none lg:min-w-0 lg:shrink lg:basis-0",
              `transition-[flex-grow,background-color,color] duration-[450ms,300ms,300ms] ${EASE} motion-reduce:transition-none`,
              // Phones and tablets: every panel open, in its deep colour.
              "bg-(--deep) text-paper",
              !on &&
                "lg:cursor-pointer lg:bg-(--soft) lg:text-ink lg:hover:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)]",
            )}
          >
            {/* The selection bar: draws across the chosen panel. */}
            <span
              aria-hidden
              className={cn(
                `absolute inset-x-0 top-0 z-10 h-1 origin-left bg-vermilion transition-transform duration-[450ms] ${EASE}`,
                on ? "scale-x-100" : "scale-x-0",
              )}
            />

            {/* Index row: number left; on the right, the arrow at rest, which turns down
                and gives way to the genre as the panel opens. */}
            <div className="flex h-10 shrink-0 items-center justify-between gap-2 px-4 pt-1 text-xs font-bold tabular-nums">
              <span>{pad(i + 1)}</span>
              <span className="relative flex min-w-0 items-center justify-end">
                <span
                  className={cn(
                    `truncate uppercase transition-[opacity,translate] duration-[250ms] ${EASE} motion-reduce:transition-none`,
                    on ? "delay-150" : "lg:absolute lg:right-0 lg:translate-x-2 lg:opacity-0",
                  )}
                >
                  {book.genre.name}
                </span>
                <Arrow
                  className={cn(
                    `hidden size-3.5 transition-[rotate,opacity,translate] duration-[250ms] ${EASE} motion-reduce:transition-none lg:block`,
                    on
                      ? "absolute right-0 rotate-90 opacity-0"
                      : "group-focus-within/panel:translate-x-1 group-hover/panel:translate-x-1",
                  )}
                />
              </span>
            </div>

            <div className="relative min-h-0 flex-1">
              {/* The cover's frame. Open (and on phones): the left 40%, full height.
                  At rest: the whole width, above the two-line title area. */}
              <Link
                href={routes.book(book.slug)}
                data-cover=""
                onClick={(e) => openFirst(e, i)}
                className={cn(
                  "absolute top-0 left-4 rounded-xs",
                  `transition-[left,right,bottom] duration-[400ms] ${EASE} motion-reduce:transition-none`,
                  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current",
                  "right-[60%] bottom-4",
                  !on && "lg:right-3 lg:bottom-[3.75rem] lg:left-3",
                )}
              >
                <span
                  className={`absolute inset-0 block transition-[translate,scale] duration-300 ${EASE} group-hover/panel:-translate-y-1 motion-reduce:transition-none ${on ? "" : "lg:group-hover/panel:scale-[1.02]"} origin-bottom`}
                >
                  <BookCover
                    title={book.title}
                    authorNames={book.authorNames}
                    coverId={book.coverId}
                    imageUrl={book.coverUrl}
                    genreSlug={book.genre.slug}
                    priority={i < 3}
                    fit="contain"
                    className="absolute inset-0 aspect-auto h-full"
                    sizes="(min-width: 1024px) 260px, 40vw"
                  />
                </span>
                <span className="sr-only">{`${book.title}, ${book.authorNames}`}</span>
              </Link>

              {/* At rest (wide screens): the title, always given two lines of room. */}
              {!on && (
                <p
                  aria-hidden
                  className="absolute inset-x-3 bottom-4 hidden h-[2.5em] text-center text-[0.8125rem] leading-[1.25] font-bold lg:line-clamp-2"
                >
                  {book.title}
                </p>
              )}

              {/* The details, one column aligned to the cover's foot, in the order a reader
                  takes it in: title, author, the bookseller's note, the edition, then a thin
                  rule, price and wishlist on one row, and the purchase button across the
                  whole column below them, so its words always have room (DE included).
                  The column is a size container: on short screens the note gives up
                  lines first, then the edition line, never the price or the button.
                  On wide screens only in the open panel (absent otherwise, so never in the
                  tab order); wiped in from the left when the panel opens. */}
              <div
                key={on ? "open" : "closed"}
                className={cn(
                  "absolute top-0 right-4 bottom-4 left-[calc(40%+1.5rem)] [container:info/size]",
                  !on && "lg:hidden",
                )}
              >
                <div
                  className={cn(
                    "flex h-full min-w-0 flex-col justify-end gap-3 [@container_info_(max-height:17rem)]:gap-2",
                    on &&
                      `transition-[clip-path,translate] delay-[140ms] duration-[240ms] [clip-path:inset(0_0_0_0)] ${EASE} motion-reduce:transition-none starting:-translate-x-3 starting:[clip-path:inset(0_100%_0_0)]`,
                  )}
                >
                  <div className="grid gap-1.5">
                    <p
                      aria-hidden
                      className="line-clamp-3 text-[clamp(1.25rem,0.9rem+0.6vw,1.625rem)] leading-[1.02] font-black tracking-[-0.03em] text-balance hyphens-auto"
                      lang={book.language}
                    >
                      {book.title}
                    </p>
                    <p aria-hidden className="line-clamp-1 text-sm font-medium">
                      {book.authorNames}
                    </p>
                  </div>
                  <p className="line-clamp-3 border-l-2 border-current pl-3 font-editorial text-[1.0625rem] leading-snug italic [@container_info_(max-height:14.5rem)]:hidden [@container_info_(max-height:19rem)]:line-clamp-2">
                    {note}
                  </p>
                  <p className="text-[0.6875rem] font-semibold tracking-[0.02em] uppercase [@container_info_(max-height:12rem)]:hidden">
                    {t(`format.${book.format}`)} · {t(`bookLang.${book.language}`)} ·{" "}
                    {t("home.edit.pages", { pages: book.pages })}
                  </p>

                  {/* Purchase: a thin rule, price and wishlist, then the full-width button. */}
                  <div className="grid gap-2.5 border-t border-current pt-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[1.375rem] leading-none font-black tracking-[-0.02em] tabular-nums">
                        {formatCents(book.priceCents)}
                      </span>
                      <WishlistButton
                        book={book}
                        className="size-10 shrink-0 rounded-none border-2 border-current bg-transparent text-current shadow-none backdrop-blur-none hover:scale-100 hover:bg-paper/10 hover:text-current focus-visible:outline-current"
                      />
                    </div>
                    <QuickAddButton
                      book={book}
                      className="h-11 w-full rounded-none border-2 border-lime bg-lime px-3 text-[0.8125rem] font-bold tracking-[0.02em] whitespace-nowrap text-ink uppercase hover:border-paper hover:bg-paper focus-visible:outline-current"
                    />
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
