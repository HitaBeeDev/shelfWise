"use client";

import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  ViewTransition,
} from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { RatingStars } from "@/components/shop/RatingStars";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";
import { Link, T, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { Arrow } from "./Arrow";
import type { Tone } from "./gallery-tones";
import type { Pick } from "./home-data";

const pad = (n: number) => String(n).padStart(2, "0");

/** The expanding gallery is a desktop layout; below this it is a swipe row. */
const WIDE = "(min-width: 1024px)";
/** The Edit's open panel takes ≈ 40% of the row; the Index's ≈ 37%. */
const OPEN_GROW = { edit: 3.3, index: 2.35 } as const;
/** The most the details give up, step by step, before they would overflow (see `useFit`). */
const FIT_STEPS = 5;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * The entrance is a keyframe so it replays on every opening and cancels cleanly when
 * interrupted. `useFit` writes data-fit 0–5; each step keeps the ones before.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-panel][data-open] [data-item] {
    animation: gallery-item var(--motion-reveal) ${EASE} backwards;
    animation-delay: calc(var(--motion-reveal-delay) + var(--k, 0) * var(--motion-stagger-tight));
  }
}
@keyframes gallery-item { from { opacity: 0; translate: 0 8px; } }
[data-fit]:not([data-fit="0"]) [data-fit-note] { -webkit-line-clamp: 2; line-clamp: 2; }
[data-fit]:not([data-fit="0"], [data-fit="1"]) [data-fit-note] { display: none; }
[data-fit]:not([data-fit="0"], [data-fit="1"], [data-fit="2"]) [data-fit-format] { display: none; }
:is([data-fit="4"], [data-fit="5"]) [data-fit-title] { -webkit-line-clamp: 2; line-clamp: 2; }
[data-fit="5"] [data-fit-author] { -webkit-line-clamp: 1; line-clamp: 1; }
`;

/**
 * Measured, not guessed: while the details are taller than the column, secondary lines
 * give way in order. Title, author, price, wishlist and the button always stay.
 */
function useFit(on: boolean) {
  const column = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = column.current;
    const inner = content.current;
    // On phones and tablets every panel is open, so every panel fits its own details.
    if (!el || !inner || (!on && window.matchMedia(WIDE).matches)) return;
    const fit = () => {
      let step = 0;
      el.dataset.fit = "0";
      while (inner.offsetHeight > el.clientHeight + 1 && step < FIT_STEPS) {
        el.dataset.fit = String(++step);
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    void document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [on]);
  return { column, content };
}

function Item({ k, className, children }: { k: number; className?: string; children: ReactNode }) {
  return (
    <div data-item="" style={{ "--k": k } as CSSProperties} className={cn("min-w-0", className)}>
      {children}
    </div>
  );
}

/** "edit": the first screen's six picks. "index": the bestseller ranking (see below). */
export type GalleryVariant = "edit" | "index";
type Entry = Omit<Pick, "note"> & { note?: string | null; tone: Tone };

/**
 * The closed caption and open details share one grid cell, so neither can reach into the
 * index row. Every change is CSS transitions, so a quick run of clicks redirects each
 * property instead of restarting. Panels open on click or focus, never on hover. A first
 * click on a closed panel's cover opens the panel, not the book.
 *
 * `variant="index"` is the Bestseller Index: the ranks never move, only the selection does.
 */
export function BookGallery({
  picks,
  variant = "edit",
  label,
}: {
  picks: Entry[];
  variant?: GalleryVariant;
  label?: string;
}) {
  const t = useT();
  const [active, setActive] = useState(0);
  // Which panel was open when the press began: pressing a cover focuses it, and focus
  // opens its panel before the click arrives, so the click alone can't tell.
  const openAtPress = useRef(0);

  /** A first click on a closed panel's cover opens the panel instead of leaving. */
  const openFirst = (e: MouseEvent, i: number) => {
    if (i === openAtPress.current || !window.matchMedia(WIDE).matches) return;
    // Enter on a focused cover (detail 0): focus already opened it, so follow the link.
    if (e.detail === 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setActive(i);
  };

  return (
    <>
      <style href="book-gallery" precedence="default">
        {CSS}
      </style>
      <ul
        aria-label={label ?? t("home.gallery.label")}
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
        {picks.map((pick, i) => (
          <Panel
            key={pick.book.id}
            pick={pick}
            variant={variant}
            i={i}
            on={i === active}
            onOpen={() => setActive(i)}
            onCoverPress={() => {
              openAtPress.current = active;
            }}
            onCoverClick={(e) => openFirst(e, i)}
          />
        ))}
      </ul>
    </>
  );
}

function Panel({
  pick: { book, note, tone },
  variant,
  i,
  on,
  onOpen,
  onCoverPress,
  onCoverClick,
}: {
  pick: Entry;
  variant: GalleryVariant;
  i: number;
  on: boolean;
  onOpen: () => void;
  onCoverPress: () => void;
  onCoverClick: (e: MouseEvent) => void;
}) {
  const t = useT();
  const { column, content } = useFit(on);
  const index = variant === "index";
  const cover = (
    <BookCover
      title={book.title}
      authorNames={book.authorNames}
      coverId={book.coverId}
      imageUrl={book.coverUrl}
      genreSlug={book.genre.slug}
      priority={!index && i < 3}
      fit="contain"
      className="absolute inset-0 aspect-auto h-full"
      sizes="(min-width: 1024px) 260px, 40vw"
    />
  );

  return (
    <li
      data-panel={variant}
      data-open={on || undefined}
      style={
        {
          "--i": i,
          "--soft": tone.soft,
          "--deep": tone.deep,
          flexGrow: on ? OPEN_GROW[variant] : 1,
        } as CSSProperties
      }
      // Keyboard focus on the cover opens the panel; focus on a closed panel's own
      // controls (the Index's wishlist) leaves the selection alone.
      onFocus={(e) => {
        if ((e.target as HTMLElement).matches("[data-cover]")) onOpen();
      }}
      // The whole closed panel is a target; inside the open one, links and buttons act.
      onClick={() => {
        if (!on && window.matchMedia(WIDE).matches) onOpen();
      }}
      className={cn(
        "group/panel relative flex h-[25rem] w-[84vw] max-w-[27rem] shrink-0 snap-start flex-col overflow-hidden sm:h-[26rem]",
        "lg:h-auto lg:w-auto lg:max-w-none lg:min-w-0 lg:shrink lg:basis-0",
        "transition-[flex-grow,background-color,color] delay-[0ms,50ms,50ms] duration-[var(--motion-layout),var(--motion-tone),var(--motion-tone)] ease-page",
        // Phones and tablets: every panel open, in its deep colour.
        "bg-(--deep) text-paper",
        !on &&
          "lg:cursor-pointer lg:bg-(--soft) lg:text-ink lg:hover:bg-[color-mix(in_srgb,var(--soft),var(--deep)_14%)] lg:hover:delay-0 lg:hover:duration-(--motion-standard) lg:has-focus-visible:bg-[color-mix(in_srgb,var(--soft),var(--deep)_14%)]",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-0 z-10 h-1 bg-vermilion transition-transform duration-[400ms] ease-page",
          on ? "origin-left scale-x-100" : "origin-right scale-x-0",
        )}
      />

      {/* Index row, in flow: number left; right, the arrow at rest, which turns down and
          gives way to the genre as the panel opens. Never shared with the details. */}
      <div
        className={cn(
          "flex shrink-0 items-center justify-between gap-3 px-4 pt-1 text-xs font-bold tabular-nums",
          index ? "h-12" : "h-10",
        )}
      >
        {index ? (
          // The rank: what the chart says, never what the reader picked. Selection only
          // recolours it (vermilion → lime) and lifts it a touch.
          <span data-scroll="rise" className="flex items-baseline gap-2">
            <span
              className={cn(
                "inline-block origin-bottom-left text-[1.75rem] leading-none font-black tracking-[-0.05em]",
                "transition-[scale,color] duration-[260ms] ease-page",
                on ? "scale-[1.2] text-lime" : "text-lime lg:text-vermilion",
              )}
            >
              {pad(i + 1)}
            </span>
          </span>
        ) : (
          <span>{pad(i + 1)}</span>
        )}
        <span className="relative flex min-w-0 items-center justify-end">
          <span
            title={book.genre.name}
            className={cn(
              "truncate uppercase transition-[opacity,translate] ease-page",
              on
                ? "delay-(--motion-reveal-delay) duration-(--motion-standard)"
                : "duration-(--motion-exit) lg:absolute lg:right-0 lg:translate-x-2 lg:opacity-0",
            )}
          >
            {index && <T k="home.index.badge" />}
            {index && " · "}
            {book.genre.name}
          </span>
          <Arrow
            className={cn(
              "hidden size-3.5 transition-[translate,opacity,rotate] duration-(--motion-fast) ease-page lg:block",
              on
                ? "absolute right-0 rotate-90 opacity-0"
                : "group-focus-within/panel:translate-x-(--hover-nudge) group-hover/panel:translate-x-(--hover-nudge)",
            )}
          />
        </span>
      </div>

      {/* The body: one grid cell (caption and details stacked in it), a size container
          whose units size and centre everything inside, so the spare height is shared
          above and below instead of collecting on one side:
          --cap      room for the closed caption (two lines of title, two of author)
          --cover-h  closed: the tallest 2:3 cover the width allows over the caption
          --top      closed: where the cover + caption group starts, centred
          --open-w   open: the cover's width, up to 46% of the panel, less when the height
                     is what limits it (the details then get the difference)
          --open-h   open: that cover's height, centred */}
      <div
        data-variant={variant}
        className="[container-type:size] relative grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] [--cap:4.5rem] [--cover-h:min((100cqw_-_1.5rem)*1.5,100cqh_-_var(--cap)_-_1.5rem)] [--open-h:calc(var(--open-w)*1.5)] [--open-w:min(100cqw*0.46_-_1rem,(100cqh_-_1rem)/1.5)] [--top:max(0.25rem,(100cqh_-_var(--cover-h)_-_0.75rem_-_var(--cap))/2)] data-[variant=index]:[--cap:7.5rem]"
      >
        {/* The cover's frame (artwork only), always the 2:3 cover itself. Open (and on
            phones): the left, up to 46%, centred in the body's height. At rest: the top of the
            centred cover + caption group. */}
        <Link
          href={routes.book(book.slug)}
          data-cover=""
          onPointerDown={onCoverPress}
          onClick={onCoverClick}
          className={cn(
            "absolute left-4 rounded-xs",
            "transition-[top,left,right,bottom] delay-[50ms] duration-(--motion-cover) ease-page",
            "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current",
            "top-[calc((100cqh_-_var(--open-h))/2)] right-[calc(100cqw_-_1rem_-_var(--open-w))] bottom-[calc((100cqh_-_var(--open-h))/2)]",
            !on &&
              "lg:top-(--top) lg:right-3 lg:bottom-[calc(100cqh_-_var(--top)_-_var(--cover-h))] lg:left-3",
          )}
        >
          <span
            data-art=""
            className={cn(
              "absolute inset-0 block origin-bottom transition-[translate,scale] duration-(--motion-standard) ease-page",
              !on &&
                "motion-reduce:scale-100! lg:group-focus-within/panel:-translate-y-(--hover-lift) lg:group-focus-within/panel:scale-[1.025] lg:group-hover/panel:-translate-y-(--hover-lift) lg:group-hover/panel:scale-[1.025]",
            )}
          >
            {index ? (
              <span
                data-scroll="art"
                data-scroll-delay={120 + i * 35}
                className="absolute inset-0 block"
              >
                {cover}
              </span>
            ) : (
              // Only the Edit's covers morph onto the book page: a book can be in both
              // sections, and a shared transition name must be unique.
              <ViewTransition name={`cover-${book.slug}`} share="morph" default="none">
                <span className="absolute inset-0 block">{cover}</span>
              </ViewTransition>
            )}
          </span>
          <span className="sr-only">{`${book.title}, ${book.authorNames}`}</span>
        </Link>

        {/* At rest (wide screens): the caption right under the cover, in flow in the
            cell, title and author as one group (4px apart), author wrapping onto a second
            line when it needs to (full name on hover). Fades out at once when the panel
            opens, back once it has narrowed. */}
        <div
          className={cn(
            "col-start-1 row-start-1 hidden content-start gap-1 self-start px-3 pt-[calc(var(--top)_+_var(--cover-h)_+_0.75rem)] text-center lg:grid",
            // The Index's caption fills exactly its reserved room, so every closed
            // panel's price row sits on the same line, however long the title.
            index &&
              "h-[calc(var(--top)_+_var(--cover-h)_+_0.75rem_+_var(--cap))] grid-rows-[auto_auto_1fr]",
            "transition-[opacity,visibility] ease-page",
            on
              ? "invisible opacity-0 duration-(--motion-exit)"
              : "delay-(--motion-tone) duration-(--motion-standard)",
          )}
        >
          <p
            aria-hidden
            className={cn(
              "line-clamp-2 text-[0.8125rem] leading-[1.25] font-bold text-balance",
              "underline decoration-transparent decoration-[1.5px] underline-offset-[3px]",
              "transition-[text-decoration-color] duration-(--motion-standard) ease-page",
              "group-focus-within/panel:decoration-current group-hover/panel:decoration-current",
            )}
          >
            {book.title}
          </p>
          <p
            aria-hidden
            title={book.authorNames}
            className="line-clamp-2 text-xs leading-4 opacity-75"
          >
            {book.authorNames}
          </p>
          {index && (
            // The Index's closed panels keep price and wishlist in reach (a click on the
            // heart never opens the panel).
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-2 flex items-center justify-between gap-2 self-end border-t border-current pt-2 text-left"
            >
              <span className="text-[0.9375rem] leading-none font-black tracking-[-0.02em] tabular-nums">
                {formatCents(book.priceCents)}
              </span>
              <WishlistButton
                book={book}
                className="size-8 shrink-0 rounded-none border-2 border-current bg-transparent text-current shadow-none backdrop-blur-none hover:scale-100 hover:bg-ink/5 hover:text-current focus-visible:outline-current [&_svg]:size-4"
              />
            </div>
          )}
        </div>

        {/* The details, beside the cover in the open panel (every panel on phones), in flow
            in the same cell, centred on the same line as the cover, in the order a reader
            takes it in: title, author, the bookseller's note, the edition, a thin rule,
            price and wishlist, then the full-width button (its words always have room,
            DE included). Closed on wide screens: faded 8px to the left and invisible
            (out of the tab order), never removed, so nothing jumps. */}
        <div
          ref={column}
          className={cn(
            "col-start-1 row-start-1 my-2 mr-4 ml-[calc(var(--open-w)_+_2.25rem)] flex min-h-0 min-w-0 flex-col justify-center",
            "transition-[opacity,translate,visibility] ease-page",
            on
              ? "duration-0"
              : "lg:invisible lg:min-w-[13rem] lg:-translate-x-1.5 lg:opacity-0 lg:duration-(--motion-exit)",
          )}
        >
          {/* Groups 16px apart; inside a group, tighter (title to author 6px). */}
          <div ref={content} className="grid shrink-0 gap-4">
            <Item k={0} className="grid gap-1.5">
              <p
                aria-hidden
                data-fit-title=""
                className="line-clamp-3 text-[clamp(1.25rem,0.9rem+0.6vw,1.625rem)] leading-[1.04] font-extrabold tracking-[-0.025em] text-balance hyphens-auto"
                lang={book.language}
              >
                {book.title}
              </p>
              <p
                aria-hidden
                data-fit-author=""
                title={book.authorNames}
                className="line-clamp-2 text-sm font-medium opacity-85"
              >
                {book.authorNames}
              </p>
            </Item>
            {note && (
              <Item k={1}>
                <p
                  data-fit-note=""
                  className="relative line-clamp-3 pl-5 font-editorial text-[1.0625rem] leading-snug italic"
                >
                  <span
                    aria-hidden
                    className="absolute top-[-0.12em] left-0 font-editorial text-[2.1rem] leading-none not-italic opacity-60"
                  >
                    &ldquo;
                  </span>
                  {note}
                </p>
              </Item>
            )}
            <Item k={note ? 2 : 1}>
              <p
                data-fit-format=""
                className="text-[0.6875rem] font-semibold tracking-[0.02em] uppercase opacity-85"
              >
                {t(`format.${book.format}`)} · {t(`bookLang.${book.language}`)} ·{" "}
                {t("home.edit.pages", { pages: book.pages })}
              </p>
            </Item>
            {index && book.ratingCount > 0 && (
              <Item k={2} className="text-xs [&_*]:text-current">
                <RatingStars rating={book.ratingAvg} count={book.ratingCount} />
              </Item>
            )}

            <div className="grid gap-2.5 border-t border-current pt-3.5">
              <Item k={3} className="flex items-center justify-between gap-3">
                <span className="text-[1.375rem] leading-none font-black tracking-[-0.02em] tabular-nums">
                  {formatCents(book.priceCents)}
                </span>
                <WishlistButton
                  book={book}
                  className="size-10 shrink-0 rounded-none border-2 border-current bg-transparent text-current shadow-none backdrop-blur-none hover:scale-100 hover:bg-paper/10 hover:text-current focus-visible:outline-current"
                />
              </Item>
              <Item k={4}>
                <QuickAddButton
                  book={book}
                  withArrow
                  className="h-11 w-full rounded-none border-2 border-lime bg-lime px-3 text-center text-[0.8125rem] leading-tight font-bold tracking-[0.02em] whitespace-normal text-ink uppercase hover:border-[color-mix(in_srgb,var(--color-lime),black_8%)] hover:bg-[color-mix(in_srgb,var(--color-lime),black_8%)] focus-visible:outline-current lg:whitespace-nowrap"
                />
              </Item>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
