"use client";

import { type CSSProperties, type MouseEvent, useEffect, useRef, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { Tone } from "./gallery-tones";
import type { Pick } from "./home-data";

const pad = (n: number) => String(n).padStart(2, "0");

/** Hover must rest this long on a panel before it opens: crossing the row changes nothing. */
const HOVER_INTENT_MS = 140;
/** The expanding gallery is a desktop layout; below this it is a swipe row. */
const WIDE = "(min-width: 1024px)";
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/**
 * ★ The signature gallery, "The Shelfwise Edit": six booksellers' picks, each in its own
 * panel with its own colour environment (gallery-tones), side by side and never
 * overlapping. It fills the height the first screen leaves it, so every cover is whole.
 *
 * - At rest a panel shows its index, the whole cover (never cropped) and the title, on a
 *   soft tint of its colour. Covers share one baseline across the row.
 * - The chosen panel widens (flex-grow, 450ms), its field deepens (350ms) and it becomes
 *   two columns: the cover beside the title, author, the staff's note, price, wishlist
 *   and Add to bag (revealed in 220ms). A vermilion bar marks it.
 * - Hover opens a panel after a short rest; click, tap or focus opens it at once. A first
 *   click or tap on a closed panel's cover opens the panel rather than leaving the page.
 * - Below 1024px: a swipe row, every panel open, no hover logic.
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
  const intend = (i: number) => {
    cancel();
    timer.current = window.setTimeout(() => setActive(i), HOVER_INTENT_MS);
  };
  const openFirst = (e: MouseEvent, i: number) => {
    if (i === active || !window.matchMedia(WIDE).matches) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    cancel();
    setActive(i);
  };

  return (
    <ul
      aria-label={t("home.gallery.label")}
      onPointerLeave={cancel}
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
            style={
              {
                "--i": i,
                "--soft": tone.soft,
                "--deep": tone.deep,
                flexGrow: on ? 3 : 1,
              } as CSSProperties
            }
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") intend(i);
            }}
            onFocus={() => {
              cancel();
              setActive(i);
            }}
            className={cn(
              "group/panel relative flex h-[25rem] w-[82vw] max-w-[26rem] shrink-0 snap-start flex-col overflow-hidden sm:h-[26rem]",
              "lg:h-auto lg:w-auto lg:max-w-none lg:min-w-0 lg:shrink lg:basis-0",
              `transition-[flex-grow,background-color,color] duration-[450ms,350ms,350ms] ${EASE} motion-reduce:transition-none`,
              // Phones and tablets: every panel open, in its deep colour.
              "bg-(--deep) text-paper",
              !on && "lg:bg-(--soft) lg:text-ink",
            )}
          >
            {/* The selection bar: draws across the chosen panel. */}
            <span
              aria-hidden
              className={cn(
                `absolute inset-x-0 top-0 h-1 origin-left bg-vermilion transition-transform duration-[450ms] ${EASE}`,
                on ? "scale-x-100" : "scale-x-0",
              )}
            />

            <div className="flex h-9 shrink-0 items-center justify-between gap-2 px-4 pt-1 text-xs font-semibold tabular-nums">
              <span>{pad(i + 1)}</span>
              <span className={cn("truncate uppercase", !on && "lg:hidden")}>
                {book.genre.name}
              </span>
              {/* At rest: a small arrow says the panel opens. */}
              <span
                aria-hidden
                className={cn(
                  "hidden transition-transform duration-200 group-hover/panel:translate-x-0.5",
                  !on && "lg:block",
                )}
              >
                →
              </span>
            </div>

            <div
              className={cn(
                "flex min-h-0 flex-1 gap-5 px-4 pb-4",
                !on && "lg:flex-col lg:items-center lg:gap-3",
              )}
            >
              {/* The cover's frame takes the room it has (beside the details when open,
                  above the title at rest); the artwork is contained in it, whole and
                  bottom-aligned, so it can never be cropped or overflow. */}
              <Link
                href={routes.book(book.slug)}
                onClick={(e) => openFirst(e, i)}
                className={cn(
                  "relative h-full w-[44%] shrink-0 rounded-xs",
                  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current",
                  !on && "lg:h-auto lg:min-h-0 lg:w-full lg:flex-1",
                )}
              >
                <span
                  className={`absolute inset-0 block transition-transform duration-500 ${EASE} group-hover/panel:-translate-y-1 motion-reduce:transition-none`}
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
                    sizes="(min-width: 1024px) 240px, 40vw"
                  />
                </span>
                <span className="sr-only">{`${book.title}, ${book.authorNames}`}</span>
              </Link>

              {/* At rest (wide screens): the title under the cover. */}
              <p
                aria-hidden
                className={cn(
                  "hidden w-full text-center text-[0.8125rem] leading-tight font-semibold",
                  !on && "lg:line-clamp-2",
                )}
              >
                {book.title}
              </p>

              {/* The details: always on phones; on wide screens only in the open panel,
                  display:none otherwise, so hidden buttons are never in the tab order. */}
              <div
                key={on ? "open" : "closed"}
                className={cn(
                  "flex min-w-0 flex-1 flex-col gap-2",
                  !on && "lg:hidden",
                  on &&
                    `transition-[opacity,translate] delay-150 duration-[220ms] ${EASE} starting:translate-y-1.5 starting:opacity-0`,
                )}
              >
                <p
                  aria-hidden
                  className="line-clamp-4 text-[clamp(1.125rem,0.9rem+0.6vw,1.5rem)] leading-[1.08] font-bold tracking-[-0.02em]"
                >
                  {book.title}
                </p>
                <p aria-hidden className="line-clamp-2 text-sm">
                  {book.authorNames}
                </p>
                <p className="line-clamp-4 font-editorial text-[1.0625rem] leading-snug italic [@media(max-height:760px)]:line-clamp-2">
                  “{note}”
                </p>
                <div className="mt-auto grid gap-2.5 pt-2">
                  <span className="text-xl font-bold tabular-nums">
                    {formatCents(book.priceCents)}
                  </span>
                  <div className="flex items-center gap-2">
                    <QuickAddButton
                      book={book}
                      className="rounded-none border-lime bg-lime text-ink hover:bg-paper"
                    />
                    <WishlistButton book={book} />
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
