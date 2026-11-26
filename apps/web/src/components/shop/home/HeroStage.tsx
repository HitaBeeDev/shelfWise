"use client";

import Link from "next/link";
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { isStrictConstraint } from "@/components/shop/search/SearchChips";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { ENTRANCE_MS } from "./HeroEntrance";
import type { ExampleSearch, ShowcaseBook, SpotlightCollection } from "./showcase";

/** Books on the stage: one in front, one either side. */
export const STAGE_BOOKS = 3;

/**
 * The three places on the stage. Desktop: the front book is a third of the stage (about
 * 230px), the others about 160px and almost fully visible beside it. The side covers lean
 * out by 4°; nothing else is tilted. `depth` scales the cursor drift: nearer moves more.
 */
const SLOTS = [
  { place: "left-[28%] sm:left-[34%] top-[2%] w-[44%] sm:w-[33%] z-30 rotate-0", depth: 5 },
  { place: "left-[70%] sm:left-[66%] top-[16%] w-[28%] sm:w-[23%] z-20 rotate-4", depth: 9 },
  { place: "left-[2%] sm:left-[11%] top-[16%] w-[28%] sm:w-[23%] z-20 -rotate-4", depth: 9 },
] as const;

/** The disc behind the books takes a quiet tint per position, so a choice changes the mood. */
const TINTS = ["bg-apricot", "bg-accent-soft", "bg-surface-sunken"] as const;

const stockText = (stock: number) =>
  stock === 0 ? "Out of stock" : stock <= 3 ? `Only ${stock} left` : "In stock";

/** A swipe longer than this (px) changes the book on touch screens. */
const SWIPE = 40;

interface HeroStageProps {
  editorial: SpotlightCollection;
  /** A chosen example search: the stage then shows what it really finds. */
  preview: ExampleSearch | null;
  onClosePreview: () => void;
}

/**
 * ★ The hero's book stage. Idle, it is three real covers and one line about the front
 * one. Hover names a cover and lifts it; choosing one brings it forward, the others take
 * its place, and the tint, title, author, price, stock and link change in the same render.
 * On desktop the covers drift a few pixels with the cursor. Choosing an example search
 * swaps the shop's selection for that search's real top matches, labelled as a search,
 * with how it was read and a link to every result. Nothing moves by itself after the
 * opening; reduced motion turns every move into a plain change.
 */
export function HeroStage({ editorial, preview, onClosePreview }: HeroStageProps) {
  const id = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<number | null>(null);
  const focusFront = useRef(false);

  const mode = preview ? `search:${preview.q}` : `editorial:${editorial.slug}`;
  const books: ShowcaseBook[] = (preview?.books ?? editorial.books).slice(0, STAGE_BOOKS);
  // The selection belongs to one set of books: a new set starts at its first book.
  const [selection, setSelection] = useState({ mode, index: 0 });
  const active = selection.mode === mode ? Math.min(selection.index, books.length - 1) : 0;
  const book = books[active];

  // The opening (HeroEntrance) plays once; afterwards the entrance attributes go away and
  // a new set of books (a search preview) arrives with a plain transition instead.
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setEntered(true), ENTRANCE_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!focusFront.current) return;
    focusFront.current = false;
    document.getElementById(`${id}-front`)?.focus({ preventScroll: true });
  }, [active, mode, id]);

  if (!book) return null;

  const select = (index: number, moveFocus = false) => {
    focusFront.current = moveFocus;
    setSelection({ mode, index: (index + books.length) % books.length });
  };

  // The cursor drift: two CSS variables on the stage, no re-render. Fine pointers only.
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage || e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = stage.getBoundingClientRect();
    stage.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    stage.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const onPointerLeave = () => {
    stageRef.current?.style.setProperty("--px", "0");
    stageRef.current?.style.setProperty("--py", "0");
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    select(active + (e.key === "ArrowRight" ? 1 : -1), true);
  };

  const strict = preview?.chips.filter((c) => isStrictConstraint(c.constraint)) ?? [];
  const preferences = preview?.chips.filter((c) => !isStrictConstraint(c.constraint)) ?? [];

  return (
    <div className="grid gap-3">
      {/* What the stage is showing: the shop's choice, or a search. Fixed height: no jumps. */}
      <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-2">
        {preview ? (
          <div key={mode} className={cn("flex flex-wrap items-center gap-2", fade)}>
            <span className="text-sm font-medium text-ink">Top matches</span>
            <ul aria-label="How we read your search" className="flex flex-wrap gap-1.5">
              {[...strict, ...preferences].slice(0, 3).map((chip) => (
                <li
                  key={chip.constraint}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-medium",
                    isStrictConstraint(chip.constraint)
                      ? "bg-accent-soft text-accent"
                      : "border border-line text-ink-muted",
                  )}
                >
                  {chip.label}
                </li>
              ))}
            </ul>
            <Link
              href={routes.search(preview.q)}
              className={cn("group/all text-sm font-medium text-accent", linkFocus)}
            >
              See all {preview.total}{" "}
              <span
                aria-hidden
                className="inline-block transition-transform duration-(--motion-press) group-hover/all:translate-x-0.5"
              >
                →
              </span>
            </Link>
            <button
              type="button"
              onClick={onClosePreview}
              className={cn(
                "ml-auto rounded-full px-2.5 py-1 text-sm text-ink-muted transition-colors duration-(--motion-press) hover:bg-surface-sunken hover:text-ink",
                linkFocus,
              )}
            >
              <span aria-hidden>← </span>Back to our picks
            </button>
          </div>
        ) : (
          <p
            key={mode}
            data-enter={entered ? undefined : "details"}
            className={cn("text-sm text-ink-muted", fade)}
          >
            <span className="font-medium text-ink">{editorial.label}</span>
            <span aria-hidden> · </span>chosen by the shop, in stock today
          </p>
        )}
      </div>

      {/* The stage: its own stacking context, so covers never rise over the sticky header. */}
      <div
        ref={stageRef}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onTouchStart={(e) => (touchStart.current = e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const start = touchStart.current;
          const end = e.changedTouches[0]?.clientX;
          touchStart.current = null;
          if (start === null || end === undefined || Math.abs(end - start) < SWIPE) return;
          select(active + (end < start ? 1 : -1));
        }}
        className="relative isolate aspect-[4/3] sm:aspect-[7/4]"
      >
        {/* The disc: a soft editorial backdrop whose tint follows the front book. */}
        <div
          aria-hidden
          data-enter={entered ? undefined : "disc"}
          style={drift(-4)}
          className={cn(
            "absolute inset-x-0 top-[3%] mx-auto aspect-square h-[94%] rounded-full",
            "transition-[background-color,translate] duration-(--motion-results) ease-page",
            preview ? "bg-accent-soft" : TINTS[active % TINTS.length],
          )}
        />

        <ul key={mode} aria-label={preview ? "Top matches" : editorial.label} onKeyDown={onKeyDown}>
          {books.map((b, i) => {
            // Position on the stage: 0 = front, 1 = right, 2 = left.
            const offset = (i - active + books.length) % books.length;
            const slot = SLOTS[offset]!;
            const front = offset === 0;
            return (
              <li
                key={b.id}
                data-enter={entered ? undefined : (["front", "right", "left"] as const)[offset]}
                className={cn(
                  "absolute",
                  // Changing places: one continuous move, never a remount.
                  "transition-[left,top,width,rotate,opacity,translate] duration-(--motion-results) ease-emphasis",
                  // A new set after the opening: rise and settle, one after another.
                  entered && "starting:translate-y-6 starting:opacity-0",
                  !front && "has-hover:z-25 has-focus-visible:z-25",
                  slot.place,
                )}
              >
                <div
                  style={drift(slot.depth)}
                  className="transition-[translate] duration-500 ease-page"
                >
                  {front ? (
                    <Link
                      id={`${id}-front`}
                      href={routes.book(b.slug)}
                      aria-label={`${b.title} by ${b.authorNames}, ${formatCents(b.priceCents)}. Open the book`}
                      className={cn(
                        "group/cover block rounded-xs transition-[translate] duration-(--motion-hover) ease-emphasis hover:-translate-y-1",
                        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
                      )}
                    >
                      <Cover book={b} front priority={i === 0 && !preview} />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => select(i, true)}
                      aria-label={`Bring forward ${b.title} by ${b.authorNames}`}
                      className={cn(
                        "group/cover relative block w-full cursor-pointer rounded-xs",
                        "transition-[translate] duration-(--motion-hover) ease-emphasis hover:-translate-y-2 focus-visible:-translate-y-2",
                        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
                      )}
                    >
                      <Cover book={b} />
                      {/* Who it is, on hover or focus (always on touch screens). */}
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-x-1.5 bottom-1.5 grid rounded-md bg-surface/95 px-2.5 py-1.5 text-left shadow-sm",
                          "translate-y-1 opacity-0 transition-[opacity,translate] duration-(--motion-hover) ease-emphasis",
                          "group-hover/cover:translate-y-0 group-hover/cover:opacity-100 group-focus-visible/cover:translate-y-0 group-focus-visible/cover:opacity-100",
                          "pointer-coarse:hidden",
                        )}
                      >
                        <span className="truncate font-serif text-sm leading-snug text-ink">
                          {b.title}
                        </span>
                        <span className="truncate text-xs text-ink-muted">{b.authorNames}</span>
                      </span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* The front book, in one line or two: everything from the same catalog item. */}
      <div
        key={`${mode}-${book.id}`}
        data-enter={entered ? undefined : "details"}
        className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:px-[11%]", fade)}
      >
        {/* Room for the "Matches" line is kept, so switching never shifts the hero. */}
        <div className="grid min-h-[4.25rem] min-w-0 content-start gap-0.5">
          <p className="truncate font-serif text-xl leading-snug text-ink">{book.title}</p>
          <p className="truncate text-sm text-ink-muted">
            {book.authorNames}
            <span aria-hidden> · </span>
            {book.format}
            <span aria-hidden> · </span>
            <span className="font-medium text-ink tabular-nums">
              {formatCents(book.priceCents)}
            </span>
            <span aria-hidden> · </span>
            <span className={book.stock <= 3 ? "text-warning" : "text-success"}>
              {stockText(book.stock)}
            </span>
          </p>
          {preview && book.matchReasons.length > 0 && (
            <p className="truncate text-xs text-ink-muted">
              Matches:{" "}
              {book.matchReasons
                .slice(0, 3)
                .map((r) => (r === "matches your words" ? "close to your description" : r))
                .join(", ")}
            </p>
          )}
        </div>
        <Link
          href={routes.book(book.slug)}
          className={cn("group/view shrink-0 text-sm font-medium text-accent", linkFocus)}
        >
          View book{" "}
          <span
            aria-hidden
            className="inline-block transition-transform duration-(--motion-press) group-hover/view:translate-x-0.5"
          >
            →
          </span>
        </Link>
      </div>

      <p aria-live="polite" className="sr-only">
        {`${preview ? "Top matches" : editorial.label}: ${book.title} by ${book.authorNames}, ${formatCents(book.priceCents)}, ${stockText(book.stock)}`}
      </p>
    </div>
  );
}

/** Drift with the cursor, scaled by depth (px at the stage's edge). */
function drift(depth: number): CSSProperties {
  return {
    translate: `calc(var(--px, 0) * ${depth}px) calc(var(--py, 0) * ${depth * 0.6}px)`,
  };
}

function Cover({
  book,
  front = false,
  priority = false,
}: {
  book: ShowcaseBook;
  front?: boolean;
  priority?: boolean;
}) {
  return (
    <BookCover
      title={book.title}
      authorNames={book.authorNames}
      coverId={book.coverId}
      imageUrl={book.coverUrl}
      genreSlug={book.genreSlug}
      priority={priority}
      sizes="(min-width: 1024px) 240px, 44vw"
      className={cn(
        "transition-shadow duration-(--motion-hover)",
        front
          ? "shadow-[0_1px_2px_rgb(var(--shadow-color)/0.14),0_22px_40px_-18px_rgb(var(--shadow-color)/0.5)] group-hover/cover:shadow-[0_2px_4px_rgb(var(--shadow-color)/0.14),0_28px_48px_-18px_rgb(var(--shadow-color)/0.55)]"
          : "shadow-[0_1px_2px_rgb(var(--shadow-color)/0.12),0_14px_26px_-14px_rgb(var(--shadow-color)/0.4)] group-hover/cover:shadow-[0_2px_4px_rgb(var(--shadow-color)/0.14),0_24px_36px_-14px_rgb(var(--shadow-color)/0.5)]",
      )}
    />
  );
}

/** Text that changes with the selection: the new words rise in. */
const fade =
  "transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:translate-y-1 starting:opacity-0";

const linkFocus =
  "rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
