"use client";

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
import { Link, useSearchText, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { ENTRANCE_MS } from "./HeroEntrance";
import type { ExampleSearch, ShowcaseBook, SpotlightCollection } from "./showcase";

/** Books on the stage: one in front, one either side. */
export const STAGE_BOOKS = 3;

/**
 * The three places on the stage, as transforms only: every cover has the front book's
 * size (27.5% of the stage on desktop, about 195px) and is centred, then moved and scaled.
 * Side covers are scaled to 80% and shifted so only about a seventh of each tucks behind
 * the front book: a selection of three, every cover recognisable. They lean out by 3°. Only translate, scale and rotate change between places, so a move is
 * composited on the GPU: no layout, no image resampling, smooth at any speed.
 * `depth` scales the cursor drift: nearer moves more.
 */
const SLOTS = [
  { place: "translate-x-[-50%] scale-100 rotate-0 z-30", depth: 5 },
  { place: "translate-x-[28%] scale-[0.8] rotate-3 z-20", depth: 9 },
  { place: "translate-x-[-128%] scale-[0.8] -rotate-3 z-20", depth: 9 },
] as const;

/** Hover must rest this long on a side cover before it comes forward (no flicker). */
const HOVER_INTENT_MS = 90;
/** After a move, hover can't start another until the books have settled. */
const MOVE_LOCK_MS = 650;

/** "In stock" / "Only 2 left" / "Out of stock", in the page's language. */
function useStockText() {
  const t = useT();
  return (stock: number) =>
    stock === 0 ? t("stock.out") : stock <= 3 ? t("stock.few", { count: stock }) : t("stock.in");
}

/** The longest the entrance waits for cover images before playing anyway. */
const READY_TIMEOUT_MS = 1200;

/** A swipe longer than this (px) changes the book on touch screens. */
const SWIPE = 40;

interface HeroStageProps {
  editorial: SpotlightCollection;
  /** A chosen example search: the stage then shows what it really finds. */
  preview: ExampleSearch | null;
  onClosePreview: () => void;
}

/**
 * ★ The hero's book stage. Idle, it is three real covers and a card for the front one.
 * Resting the mouse on a side cover (or clicking, tapping, swiping, ← →) brings it forward
 * while the others glide to their new places, and the card's title, author, price, stock
 * and link change in the same render.
 * On desktop the covers drift a few pixels with the cursor. Choosing an example search
 * swaps the shop's selection for that search's real top matches, labelled as a search,
 * with how it was read and a link to every result. Nothing moves by itself after the
 * opening; reduced motion turns every move into a plain change.
 */
export function HeroStage({ editorial, preview, onClosePreview }: HeroStageProps) {
  const id = useId();
  const t = useT();
  const searchText = useSearchText();
  const stockText = useStockText();
  const label = editorial.labelKey ? t(editorial.labelKey) : editorial.label;
  const stageRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<number | null>(null);
  const focusFront = useRef(false);
  const hoverTimer = useRef<number | null>(null);
  const moving = useRef(false);
  const lastPointer = useRef<{ x: number; y: number } | null>(null);

  const mode = preview ? `search:${preview.q}` : `editorial:${editorial.slug}`;
  const books: ShowcaseBook[] = (preview?.books ?? editorial.books).slice(0, STAGE_BOOKS);
  // The selection belongs to one set of books: a new set starts at its first book.
  const [selection, setSelection] = useState({ mode, index: 0 });
  const active = selection.mode === mode ? Math.min(selection.index, books.length - 1) : 0;
  const book = books[active];

  // The opening (HeroEntrance) plays once; afterwards the entrance attributes go away and
  // a new set of books (a search preview) arrives with a plain transition instead.
  // It waits, hidden, until the covers are decoded (or READY_TIMEOUT_MS passes), so the
  // books never pop in half-way through their move.
  const rootRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const images = [...(rootRef.current?.querySelectorAll("img") ?? [])];
    const decoded = Promise.all(
      images.map((img) =>
        (img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener("load", () => resolve(), { once: true });
              img.addEventListener("error", () => resolve(), { once: true });
            })
        ).then(() => img.decode().catch(() => {})),
      ),
    );
    const timeout = new Promise<void>((resolve) => setTimeout(resolve, READY_TIMEOUT_MS));
    void Promise.race([decoded, timeout]).then(() => {
      // Two frames: the browser paints the hidden state before the entrance starts.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!cancelled) setReady(true);
        }),
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setEntered(true), ENTRANCE_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    if (!focusFront.current) return;
    focusFront.current = false;
    document.getElementById(`${id}-front`)?.focus({ preventScroll: true });
  }, [active, mode, id]);

  if (!book) return null;

  const select = (index: number, moveFocus = false) => {
    focusFront.current = moveFocus;
    moving.current = true;
    window.setTimeout(() => (moving.current = false), MOVE_LOCK_MS);
    setSelection({ mode, index: (index + books.length) % books.length });
  };

  // Hover brings a side cover forward, after a short rest and only on real mouse
  // movement: a book sliding under a still cursor never selects itself.
  const onCoverPointerMove = (e: PointerEvent<HTMLElement>, index: number) => {
    if (e.pointerType !== "mouse" || index === active) return;
    if (moving.current || hoverTimer.current) return;
    const last = lastPointer.current;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    if (last && last.x === e.clientX && last.y === e.clientY) return;
    hoverTimer.current = window.setTimeout(() => {
      hoverTimer.current = null;
      select(index);
    }, HOVER_INTENT_MS);
  };
  const cancelHover = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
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

  return (
    <div ref={rootRef} data-stage="" data-ready={ready ? "" : undefined} className="grid gap-2">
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
        className="relative isolate aspect-[4/3] sm:aspect-[2/1]"
      >
        {/* The disc: the composition's one soft, decorative colour. */}
        <div
          aria-hidden
          data-enter={entered ? undefined : "disc"}
          style={drift(-4)}
          className={cn(
            "absolute inset-x-0 top-[2%] mx-auto aspect-square h-[96%] rounded-full bg-accent-soft",
            "transition-[translate] duration-(--motion-results) ease-page",
          )}
        />

        <ul key={mode} aria-label={preview ? t("stage.topMatches") : label} onKeyDown={onKeyDown}>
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
                  "absolute top-[4%] left-1/2 w-[38%] sm:w-[27.5%]",
                  // Changing places: one continuous, composited move. Never a remount.
                  "transition-[translate,scale,rotate,opacity] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  // A new set after the opening: rise and settle.
                  entered && "starting:opacity-0",
                  slot.place,
                )}
              >
                <div
                  style={drift(slot.depth)}
                  className="transition-[translate] duration-500 ease-page"
                >
                  {/* Always the same link, so the cover never reloads when it moves. A side
                      cover's click brings it forward; the front one's opens the book. */}
                  <Link
                    id={front ? `${id}-front` : undefined}
                    href={routes.book(b.slug)}
                    onPointerMove={(e) => onCoverPointerMove(e, i)}
                    onPointerLeave={cancelHover}
                    onClick={(e) => {
                      if (front || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                      e.preventDefault();
                      select(i, true);
                    }}
                    aria-current={front ? "true" : undefined}
                    aria-label={
                      front
                        ? t("stage.open", {
                            title: b.title,
                            author: b.authorNames,
                            price: formatCents(b.priceCents),
                          })
                        : t("stage.bringForward", { title: b.title, author: b.authorNames })
                    }
                    className={cn(
                      "group/cover block rounded-xs",
                      "transition-[translate] duration-(--motion-hover) ease-emphasis",
                      front ? "hover:-translate-y-1.5" : "cursor-pointer hover:-translate-y-2",
                      "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
                    )}
                  >
                    <Cover book={b} front={front} priority={i === 0 && !preview} />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* The front book's card, centred under it, between the previous / next arrows:
          everything from the same catalog item. A fixed height, so switching to a search
          preview (one more line) never shifts the hero. */}
      <div className="flex min-h-[8.5rem] items-start justify-center gap-3 sm:gap-6">
        <StepButton direction={-1} onClick={() => select(active - 1)} />
        <div
          key={`${mode}-${book.id}`}
          data-enter={entered ? undefined : "details"}
          className={cn("grid w-full max-w-sm min-w-0 justify-items-center text-center", fade)}
        >
          <p className="text-xs font-medium text-ink-muted tabular-nums">
            {t("stage.position", {
              label: preview ? t("stage.topMatch") : label,
              n: active + 1,
              total: books.length,
            })}
          </p>
          <p className="mt-1 w-full truncate font-serif text-[1.375rem] leading-snug text-ink">
            {book.title}
          </p>
          <p className="w-full truncate text-sm text-ink-muted">
            {book.authorNames}
            <span aria-hidden> · </span>
            {t(`format.${book.format}`)}
          </p>
          <p className="mt-0.5 flex items-baseline gap-2.5">
            <span className="text-base font-semibold text-ink tabular-nums">
              {formatCents(book.priceCents)}
            </span>
            <span className={cn("text-sm", book.stock <= 3 ? "text-warning" : "text-success")}>
              {stockText(book.stock)}
            </span>
          </p>
          {preview && book.matchReasons.length > 0 && (
            <p className="w-full truncate text-xs text-ink-muted">
              {t("stage.matches", {
                reasons: book.matchReasons
                  .slice(0, 3)
                  .map((r) =>
                    r === "matches your words" ? t("stage.closeToDescription") : searchText(r),
                  )
                  .join(", "),
              })}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm">
            <Link
              href={routes.book(book.slug)}
              className={cn("group/view font-medium text-accent", linkFocus)}
            >
              {t("stage.viewDetails")}{" "}
              <span
                aria-hidden
                className="inline-block transition-transform duration-150 group-hover/view:translate-x-0.5"
              >
                →
              </span>
            </Link>
            {preview && (
              <>
                <Link
                  href={routes.search(preview.q)}
                  className={cn("font-medium text-ink", linkFocus)}
                >
                  {t("stage.seeAll", { count: preview.total })}
                </Link>
                <button
                  type="button"
                  onClick={onClosePreview}
                  className={cn("text-ink-muted hover:text-ink", linkFocus)}
                >
                  {t("stage.back")}
                </button>
              </>
            )}
          </div>
        </div>
        <StepButton direction={1} onClick={() => select(active + 1)} />
      </div>

      <p aria-live="polite" className="sr-only">
        {t("stage.announce", {
          label: preview ? t("stage.topMatches") : label,
          title: book.title,
          author: book.authorNames,
          price: formatCents(book.priceCents),
          stock: stockText(book.stock),
        })}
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

/** Previous / next book: quiet round buttons beside the card. */
function StepButton({ direction, onClick }: { direction: 1 | -1; onClick: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === -1 ? t("stage.prev") : t("stage.next")}
      className={cn(
        "mt-5 grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-muted",
        "transition-[border-color,color,scale] duration-150 hover:border-ink hover:text-ink active:scale-95",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className={cn("size-4", direction === -1 && "rotate-180")}
      >
        <path
          d="M6 3l5 5-5 5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/** Text that changes with the selection: the new words rise in. */
const fade =
  "transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:translate-y-1 starting:opacity-0";

const linkFocus =
  "rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
