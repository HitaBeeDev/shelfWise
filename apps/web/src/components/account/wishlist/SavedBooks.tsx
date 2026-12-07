"use client";

import type { WishlistItem, WishlistList } from "@shelfwise/shared";
import {
  type CSSProperties,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { pad2 } from "@/components/account/edition/edition-data";
import { BookCover } from "@/components/shop/BookCover";
import { toneForBook } from "@/components/shop/home/gallery-tones";
import { formatCents, TaxNote } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { Link, T, useFormat, useLang, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { BookOptionsDialog } from "./BookOptionsDialog";
import {
  type Composition,
  compositionFor,
  EASE,
  reducedMotion,
  type Sort,
  sortItems,
  type View,
} from "./collection";

/** The catalog's quiet "Add to cart →": an ink outline; lime only answers a hover. */
const ADD =
  "relative z-10 min-h-10 w-full rounded-none border border-ink bg-transparent px-3 py-1 text-center text-xs leading-tight font-medium tracking-[0.04em] whitespace-normal text-ink uppercase hover:bg-transparent hover:text-[#171714] focus-visible:outline-offset-2 focus-visible:outline-ink data-[stage=added]:text-[#171714]";

/** The gallery's columns for each composition (the list view has its own rows). */
const GRID: Record<Composition, string> = {
  // Side by side from tablets; a single book keeps one column's width, never the page's.
  feature: "grid gap-4 md:grid-cols-2 lg:gap-5",
  gallery: "grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:gap-x-6",
  compact: "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
};

/** Timings (ms) of the collection's own motion, on the page easing. */
const MOTION = { leave: 170, arrive: 280, reflow: 400 } as const;

/**
 * ★ A list's books, set by how many there are (compositionFor): one or two as features,
 * a large cover beside its title, author, format, availability, price and "Add to cart";
 * three or four as a spacious gallery; five or more as the compact collection grid. The
 * list view is the reader's choice and stays a compact row per book whatever the count.
 *
 * Every book is one <li> keyed by its saved edition in one <ul>, so nothing remounts
 * when the composition changes: each book glides from where it was to its new place
 * while its new setting fades up (FLIP, 400ms). Removing a book fades it and shrinks it
 * to 97% (170ms) before it leaves the real list (the hook's optimistic update, rolled
 * back with a toast if refused); a book that arrives rises 8px in (280ms).
 */
export function SavedBooks({
  list,
  lists,
  sort,
  view,
}: {
  list: WishlistList;
  lists: WishlistList[];
  sort: Sort;
  view: View;
}) {
  const lang = useLang();
  const wishlist = useWishlist();
  const containerRef = useRef<HTMLUListElement>(null);
  const items = sortItems(list.items, sort, lang);
  const composition: Composition | "list" = view === "list" ? "list" : compositionFor(items.length);
  const leaving = useRef(new Set<string>());
  const [editing, setEditing] = useState<{ id: string; open: boolean } | null>(null);
  const editingItem = editing && list.items.find((i) => i.productId === editing.id);

  useFlip(containerRef, items.map((i) => i.productId).join("|"), composition);

  const remove = (item: WishlistItem) => {
    if (leaving.current.has(item.productId)) return;
    const go = () => {
      leaving.current.delete(item.productId);
      wishlist.removeItem(list.id, item.productId);
    };
    const el = containerRef.current?.querySelector<HTMLElement>(
      `[data-flip="${CSS.escape(item.productId)}"]`,
    );
    if (!el || reducedMotion()) return go();
    leaving.current.add(item.productId);
    el.style.pointerEvents = "none";
    el.animate(
      [
        { opacity: 1, scale: 1 },
        { opacity: 0, scale: 0.97 },
      ],
      { duration: MOTION.leave, easing: EASE, fill: "forwards" },
    ).finished.then(go, go);
  };

  const open = (item: WishlistItem) => setEditing({ id: item.productId, open: true });

  return (
    <>
      <ul
        // A new presentation (grid ↔ list) is a new element; the compositions are not.
        key={view}
        ref={containerRef}
        data-wl-composition={composition}
        className={cn(
          "relative",
          composition === "list" ? "grid border-b border-line" : GRID[composition],
        )}
      >
        {items.map((item, i) => (
          <li
            key={item.productId}
            data-flip={item.productId}
            className={composition === "list" ? "border-t border-line first:border-t-0" : undefined}
          >
            {composition === "list" ? (
              <SavedRow
                item={item}
                list={list}
                onRemove={() => remove(item)}
                onOptions={() => open(item)}
              />
            ) : composition === "feature" ? (
              <SavedFeature
                item={item}
                list={list}
                n={i + 1}
                onRemove={() => remove(item)}
                onOptions={() => open(item)}
              />
            ) : (
              <SavedCard
                item={item}
                list={list}
                roomy={composition === "gallery"}
                onRemove={() => remove(item)}
                onOptions={() => open(item)}
              />
            )}
          </li>
        ))}
      </ul>

      {editingItem && (
        <BookOptionsDialog
          key={editingItem.productId}
          list={list}
          item={editingItem}
          lists={lists}
          open={editing?.open ?? false}
          onClose={() => setEditing((e) => e && { ...e, open: false })}
          onRemove={() => remove(editingItem)}
        />
      )}
    </>
  );
}

/**
 * FLIP for the books. After each change of order or composition, every book that moved
 * is played from where it was to where it is (translate, 400ms); when the composition
 * itself changed, each book's new setting also fades up over the same glide. A book that
 * wasn't there rises in. Places are kept relative to the list (offsets) and refreshed
 * when it resizes, so scrolling and resizing never count as movement. Nothing moves
 * with reduced motion.
 */
function useFlip(ref: RefObject<HTMLElement | null>, order: string, composition: string) {
  const places = useRef(new Map<string, { x: number; y: number }>());
  const lastComposition = useRef(composition);

  const read = () => {
    const next = new Map<string, { x: number; y: number; el: HTMLElement }>();
    for (const el of ref.current?.querySelectorAll<HTMLElement>("[data-flip]") ?? []) {
      next.set(el.dataset.flip!, { x: el.offsetLeft, y: el.offsetTop, el });
    }
    return next;
  };
  const remember = (now: ReturnType<typeof read>) => {
    places.current = new Map([...now].map(([k, { x, y }]) => [k, { x, y }]));
  };

  useLayoutEffect(() => {
    const before = places.current;
    const recomposed = lastComposition.current !== composition;
    lastComposition.current = composition;
    const now = read();
    if (before.size > 0 && !reducedMotion()) {
      for (const [key, { x, y, el }] of now) {
        const was = before.get(key);
        if (!was) {
          el.animate(
            [
              { opacity: 0, translate: "0 8px" },
              { opacity: 1, translate: "0 0" },
            ],
            { duration: MOTION.arrive, easing: EASE, fill: "backwards" },
          );
          continue;
        }
        const moved = was.x !== x || was.y !== y;
        if (!moved && !recomposed) continue;
        el.animate(
          [
            {
              translate: `${was.x - x}px ${was.y - y}px`,
              ...(recomposed ? { opacity: 0.35 } : {}),
            },
            { translate: "0 0", ...(recomposed ? { opacity: 1 } : {}) },
          ],
          { duration: MOTION.reflow, easing: EASE },
        );
      }
    }
    remember(now);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when order or setting change
  }, [order, composition]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => remember(read()));
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new list element per view
  }, [composition === "list"]);
}

function Availability({ stock }: { stock: number }) {
  if (stock === 0) return <T k="stock.out" />;
  if (stock <= 3) return <T k="stock.few" vars={{ count: stock }} />;
  return null;
}

/**
 * The saved heart (remove from this list, vermilion) and "⋯" (the book's options).
 * Understated: no frame, a faint wash behind them on a cover field ("overlay"), a soft
 * fill on hover; 36px targets with the ink focus frame.
 */
function BookActions({
  item,
  list,
  onRemove,
  onOptions,
  tone = "overlay",
}: {
  item: WishlistItem;
  list: WishlistList;
  onRemove: () => void;
  onOptions: () => void;
  /** On a cover's field, on a feature's field (both light in every theme), or on the page. */
  tone?: "overlay" | "field" | "plain";
}) {
  const t = useT();
  const button = cn(
    "grid size-9 place-items-center transition-[background-color,opacity] duration-(--motion-fast) ease-page",
    "focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:opacity-50",
    tone === "plain"
      ? "text-ink hover:bg-ink/8 focus-visible:outline-ink"
      : "text-[#171714] focus-visible:outline-[#171714]",
    tone === "overlay" && "bg-[#f3f0e7]/55 hover:bg-[#f3f0e7]/95",
    tone === "field" && "hover:bg-[#171714]/8",
  );
  return (
    <div className="relative z-10 flex gap-px">
      <button
        type="button"
        onClick={onOptions}
        aria-haspopup="dialog"
        aria-label={t("wishPage.options", { title: item.book.title })}
        title={t("wishPage.optionsShort")}
        className={cn(
          button,
          // Quieter until the book is hovered or focused, where there's a pointer.
          "[@media(hover:hover)]:opacity-60 [@media(hover:hover)]:group-focus-within/saved:opacity-100 [@media(hover:hover)]:group-hover/saved:opacity-100",
        )}
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <circle cx="3.5" cy="8" r="1.1" fill="currentColor" />
          <circle cx="8" cy="8" r="1.1" fill="currentColor" />
          <circle cx="12.5" cy="8" r="1.1" fill="currentColor" />
        </svg>
      </button>
      <button
        type="button"
        onClick={onRemove}
        disabled={list.id === "pending"}
        aria-label={t("wishItem.remove", { title: item.book.title, list: list.name })}
        title={t("common.remove")}
        className={button}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-[1.125rem] text-[#dc412c]">
          <path
            d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}

/** The title as the book's one link: its ::after covers the whole piece. */
function TitleLink({ item, className }: { item: WishlistItem; className?: string }) {
  return (
    <Link
      href={routes.book(item.book.slug)}
      className={cn(
        "underline decoration-transparent decoration-[1.5px] underline-offset-[3px] transition-[text-decoration-color] duration-(--motion-fast) group-hover/saved:decoration-current",
        "after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-offset-4 after:focus-visible:outline-ink",
        className,
      )}
    >
      {item.book.title}
    </Link>
  );
}

function Cover({ item, sizes }: { item: WishlistItem; sizes: string }) {
  const { book } = item;
  return (
    // Lifts 4px on hover or focus (200ms); never scales.
    <span className="absolute inset-0 block transition-[translate] duration-(--motion-hover) ease-page group-focus-within/saved:-translate-y-1 group-hover/saved:-translate-y-1 motion-reduce:translate-none">
      <BookCover
        title={book.title}
        authorNames={book.authorNames}
        coverId={book.coverId}
        imageUrl={book.coverUrl}
        genreSlug={book.genre.slug}
        sizes={sizes}
        // Never `priority`: that gives a cover 3s before the typographic one replaces
        // it for good, and Open Library often needs longer for a size not yet cached.
        fit="contain"
        className="absolute inset-0 aspect-auto h-full"
      />
    </span>
  );
}

function FormatLine({ item }: { item: WishlistItem }) {
  return item.anyFormat ? <T k="wishPage.anyFormat" /> : <T k={`format.${item.book.format}`} />;
}

/** One or two books: a feature. The cover large on the book's soft field, its words beside it. */
function SavedFeature({
  item,
  list,
  n,
  onRemove,
  onOptions,
}: {
  item: WishlistItem;
  list: WishlistList;
  n: number;
  onRemove: () => void;
  onOptions: () => void;
}) {
  const { book } = item;
  const tone = toneForBook(book.id);

  return (
    <article
      style={{ "--soft": tone.soft, "--deep": tone.deep } as CSSProperties}
      className="group/saved relative grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-5 bg-(--soft) p-4 text-[#171714] transition-[background-color] duration-(--motion-hover) ease-page group-focus-within/saved:bg-[color-mix(in_srgb,var(--soft),var(--deep)_8%)] hover:bg-[color-mix(in_srgb,var(--soft),var(--deep)_8%)] sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-7 sm:p-6"
    >
      <div className="relative aspect-[2/3] self-start">
        <Cover item={item} sizes="(min-width: 640px) 192px, 144px" />
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <p className="pt-2 text-[0.6875rem] font-semibold tracking-[0.08em] uppercase opacity-75">
            {pad2(n)} <span aria-hidden>/</span> <FormatLine item={item} />
          </p>
          <div className="-mt-1 -mr-1">
            <BookActions
              item={item}
              list={list}
              onRemove={onRemove}
              onOptions={onOptions}
              tone="field"
            />
          </div>
        </div>

        <h3
          className="mt-2 line-clamp-3 font-editorial text-[clamp(1.625rem,1.2rem+1.2vw,2.25rem)] leading-[1.02] [overflow-wrap:anywhere] italic"
          title={book.title}
        >
          <TitleLink item={item} className="after:focus-visible:outline-[#171714]" />
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm opacity-80" title={book.authorNames}>
          {book.authorNames}
        </p>
        {item.note && (
          <p className="mt-2 line-clamp-2 font-editorial text-base leading-snug italic">
            “{item.note}”
          </p>
        )}

        <div className="mt-auto grid gap-2 pt-5">
          {book.stock <= 3 && (
            <p className="text-xs font-medium">
              <Availability stock={book.stock} />
            </p>
          )}
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span className="text-xl leading-tight font-medium tabular-nums">
              {formatCents(book.priceCents)}
            </span>
            <TaxNote className="relative z-10 text-[0.6875rem] text-[#171714]/70" />
          </div>
          {book.stock > 0 && (
            <div className="max-w-60">
              <QuickAddButton
                book={book}
                withArrow
                spread
                className={cn(ADD, "border-[#171714] text-[#171714]")}
              />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

/** Three or more books: a tile, the cover on its soft field, the words on paper under it. */
function SavedCard({
  item,
  list,
  roomy,
  onRemove,
  onOptions,
}: {
  item: WishlistItem;
  list: WishlistList;
  /** The spacious gallery (three or four books): larger covers, a little more air. */
  roomy: boolean;
  onRemove: () => void;
  onOptions: () => void;
}) {
  const { book } = item;
  const tone = toneForBook(book.id);

  return (
    <article
      style={{ "--soft": tone.soft, "--deep": tone.deep } as CSSProperties}
      className="group/saved relative flex h-full flex-col"
    >
      <div
        className={cn(
          "relative bg-(--soft) transition-[background-color] duration-(--motion-hover) ease-page group-focus-within/saved:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)] group-hover/saved:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)]",
          // Capped by the window's height, so on a laptop the first row's words come into
          // view with it; on short windows the covers keep a generous minimum instead.
          roomy
            ? "aspect-[6/7] max-h-[clamp(18rem,calc(100dvh-26rem),26rem)] w-full"
            : "aspect-[5/6] max-h-[clamp(15rem,calc(100dvh-28rem),21rem)] w-full",
        )}
      >
        {/* The cover starts under the corner actions, so they never sit on the artwork. */}
        <div
          className={cn(
            "absolute bottom-[6%]",
            roomy ? "inset-x-[16%] top-11" : "inset-x-[12%] top-11",
          )}
        >
          <Cover
            item={item}
            sizes={
              roomy
                ? "(min-width: 1024px) 22vw, (min-width: 768px) 26vw, 40vw"
                : "(min-width: 1280px) 220px, (min-width: 1024px) 20vw, (min-width: 640px) 28vw, 42vw"
            }
          />
        </div>
        <div className="absolute top-1.5 right-1.5">
          <BookActions item={item} list={list} onRemove={onRemove} onOptions={onOptions} />
        </div>
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <div className="grid content-start gap-1">
          <h3
            className={cn(
              "line-clamp-2 leading-[1.25] font-semibold tracking-[-0.005em] text-ink",
              roomy ? "text-base" : "text-[0.9375rem]",
            )}
            title={book.title}
          >
            <TitleLink item={item} />
          </h3>
          <p className="line-clamp-1 text-[0.8125rem] text-ink-muted" title={book.authorNames}>
            {book.authorNames}
          </p>
          {item.note && (
            <p className="line-clamp-2 font-editorial text-[0.9375rem] leading-snug italic">
              “{item.note}”
            </p>
          )}
        </div>

        <div className="mt-auto pt-3">
          <div className="grid gap-2 border-t border-ink/20 pt-2.5">
            <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-[0.6875rem] font-medium tracking-[0.03em] text-ink-muted uppercase">
              <span>
                <FormatLine item={item} />
              </span>
              <span className={cn(book.stock > 0 && book.stock <= 3 && "text-warning")}>
                <Availability stock={book.stock} />
              </span>
            </p>
            <div className="grid gap-1">
              <span className="text-[1.0625rem] leading-[1.3] font-medium tabular-nums">
                {formatCents(book.priceCents)}
              </span>
              <TaxNote className="relative z-10 text-[0.6875rem] leading-snug" />
            </div>
            {book.stock > 0 && <QuickAddButton book={book} withArrow spread className={ADD} />}
          </div>
        </div>
      </div>
    </article>
  );
}

/** The list view: a compact row per book, whatever the count. */
function SavedRow({
  item,
  list,
  onRemove,
  onOptions,
}: {
  item: WishlistItem;
  list: WishlistList;
  onRemove: () => void;
  onOptions: () => void;
}) {
  const { book } = item;
  const format = useFormat();
  const tone = toneForBook(book.id);

  return (
    <article className="group/saved relative grid grid-cols-[4rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-6">
      <div
        style={{ backgroundColor: tone.soft }}
        className="relative row-span-2 aspect-[2/3] self-start sm:row-span-1"
      >
        <span className="absolute inset-1.5 block">
          <Cover item={item} sizes="72px" />
        </span>
      </div>

      <div className="grid min-w-0 content-center gap-0.5">
        <h3 className="truncate text-[0.9375rem] font-semibold text-ink" title={book.title}>
          <TitleLink item={item} />
        </h3>
        <p className="truncate text-[0.8125rem] text-ink-muted">{book.authorNames}</p>
        {item.note && (
          <p className="truncate font-editorial text-[0.9375rem] italic">“{item.note}”</p>
        )}
        <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-ink-muted">
          <span>
            <FormatLine item={item} />
          </span>
          <span aria-hidden>·</span>
          <T k="wishPage.saved" vars={{ date: format.shortDate(item.addedAt) }} />
          {book.stock <= 3 && (
            <>
              <span aria-hidden>·</span>
              <span className={cn("font-medium", book.stock > 0 && "text-warning")}>
                <Availability stock={book.stock} />
              </span>
            </>
          )}
        </p>
      </div>

      <div className="col-start-2 flex flex-wrap items-center gap-3 sm:col-start-auto sm:flex-nowrap sm:justify-end">
        <span className="text-base font-medium tabular-nums">{formatCents(book.priceCents)}</span>
        {book.stock > 0 && (
          <div className="w-40">
            <QuickAddButton book={book} withArrow spread className={ADD} />
          </div>
        )}
        <BookActions
          item={item}
          list={list}
          onRemove={onRemove}
          onOptions={onOptions}
          tone="plain"
        />
      </div>
    </article>
  );
}
