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
import { useCartActions } from "@/components/providers/CartProvider";
import { BookCover } from "@/components/shop/BookCover";
import { toneForBook } from "@/components/shop/home/gallery-tones";
import { formatCents, TaxNote } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { Link, T, useFormat, useLang, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { BookOptionsDialog } from "./BookOptionsDialog";
import { EASE, inStock, reducedMotion, type Sort, sortItems, SORTS, type View } from "./collection";

/** The catalog's quiet "Add to cart →": an ink outline; lime only answers a hover. */
const ADD =
  "relative z-10 min-h-10 w-full rounded-none border border-ink bg-transparent px-3 py-1 text-center text-xs leading-tight font-medium tracking-[0.04em] whitespace-normal text-ink uppercase hover:bg-transparent hover:text-[#171714] focus-visible:outline-offset-2 focus-visible:outline-ink data-[stage=added]:text-[#171714]";

/** Secondary actions: always there on touch; quieter until hover or focus with a pointer. */
const SECONDARY =
  "transition-opacity duration-(--motion-hover) ease-page [@media(hover:hover)]:opacity-55 [@media(hover:hover)]:group-hover/saved:opacity-100 [@media(hover:hover)]:group-focus-within/saved:opacity-100";

/**
 * ★ A list's books: the toolbar (the list's name and real count, "Add all to cart" for
 * what's in stock, sort, grid or list), then the books.
 *
 * Grid: 2 → 3 → 4 → 5 columns, each book on its own soft field (the catalog's quiet
 * tones), the whole cover at its own proportions, never overlapping; title, author,
 * availability, the price in medium weight, the outlined "Add to cart →" (only when in
 * stock), and the saved heart (remove) and "⋯" (options) in the field's corner.
 * List: a compact row per book with the same facts and actions.
 *
 * Removing: the book fades and shrinks to 96% (180ms), then leaves the real list (the
 * hook's optimistic update, rolled back with a toast if refused); the others glide into
 * the gap (FLIP, 360ms). Any other change to the order (sorting, a book moved here or
 * saved elsewhere) glides the same way; a newly arrived book rises in.
 */
export function SavedBooks({
  list,
  lists,
  sort,
  view,
  onSort,
  onView,
}: {
  list: WishlistList;
  lists: WishlistList[];
  sort: Sort;
  view: View;
  onSort: (sort: Sort) => void;
  onView: (view: View) => void;
}) {
  const t = useT();
  const lang = useLang();
  const wishlist = useWishlist();
  const cart = useCartActions();
  const containerRef = useRef<HTMLUListElement>(null);
  const items = sortItems(list.items, sort, lang);
  const buyable = inStock(list);
  const leaving = useRef(new Set<string>());
  // The grid / list switch rises the books in; the list's own arrival is the panel's.
  const [switched, setSwitched] = useState(false);
  const [editing, setEditing] = useState<{ id: string; open: boolean } | null>(null);
  const editingItem = editing && list.items.find((i) => i.productId === editing.id);

  useFlip(containerRef, items.map((i) => i.productId).join("|"), view);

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
        { opacity: 0, scale: 0.96 },
      ],
      {
        duration: 180,
        easing: EASE,
        fill: "forwards",
      },
    ).finished.then(go, go);
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-ink pb-3">
        <h2 className="flex min-w-0 items-baseline gap-2">
          <span className="truncate text-2xl font-semibold tracking-[-0.02em]">{list.name}</span>
          <span className="text-sm text-ink-muted tabular-nums">
            <span aria-hidden>{pad2(list.items.length)}</span>
            <span className="sr-only">
              {t(list.items.length === 1 ? "wishPage.count.one" : "wishPage.count.other", {
                count: list.items.length,
              })}
            </span>
          </span>
        </h2>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {buyable.length > 0 && (
            <button
              type="button"
              onClick={() => cart.addMany(buyable)}
              className="h-9 border border-ink px-3 text-xs font-medium tracking-[0.04em] uppercase transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {t(buyable.length === list.items.length ? "wishList.addAll" : "wishList.addInStock", {
                count: buyable.length,
                total: formatCents(buyable.reduce((sum, b) => sum + b.priceCents, 0)),
              })}
            </button>
          )}
          <label className="relative flex h-9 items-center gap-2 text-sm">
            <span className="sr-only">{t("wishPage.sort")}</span>
            <select
              value={sort}
              onChange={(e) => onSort(e.currentTarget.value as Sort)}
              className="h-9 appearance-none bg-transparent pr-6 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {t(`wishPage.sort.${s}`)}
                </option>
              ))}
            </select>
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              className="pointer-events-none absolute right-0 size-4"
            >
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </label>
          <div role="group" aria-label={t("wishPage.view")} className="flex">
            {(["grid", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                aria-label={t(`wishPage.view.${v}`)}
                title={t(`wishPage.view.${v}`)}
                onClick={() => {
                  if (v === view) return;
                  setSwitched(true);
                  onView(v);
                }}
                className="grid size-9 place-items-center text-ink-muted transition-colors duration-(--motion-fast) hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink aria-pressed:text-ink"
              >
                <ViewIcon view={v} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <ul
        key={view}
        ref={containerRef}
        data-wl-in={switched ? "" : undefined}
        className={cn(
          "relative",
          view === "grid"
            ? "grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5"
            : "grid border-b border-line",
        )}
      >
        {items.map((item, i) => (
          <li
            key={item.productId}
            data-flip={item.productId}
            className={view === "list" ? "border-t border-line first:border-t-0" : undefined}
          >
            {view === "grid" ? (
              <SavedCard
                item={item}
                list={list}
                priority={i < 5}
                onRemove={() => remove(item)}
                onOptions={() => setEditing({ id: item.productId, open: true })}
              />
            ) : (
              <SavedRow
                item={item}
                list={list}
                onRemove={() => remove(item)}
                onOptions={() => setEditing({ id: item.productId, open: true })}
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
    </div>
  );
}

/**
 * FLIP for the books: after each change of order, every book that moved is played from
 * where it was to where it is (translate, 360ms); one that wasn't there rises in. The
 * places are kept relative to the list (offsets), refreshed when it resizes, so scrolling
 * and resizing never count as movement.
 */
function useFlip(ref: RefObject<HTMLElement | null>, order: string, view: View) {
  const places = useRef(new Map<string, { x: number; y: number }>());

  const read = () => {
    const next = new Map<string, { x: number; y: number; el: HTMLElement }>();
    for (const el of ref.current?.querySelectorAll<HTMLElement>("[data-flip]") ?? []) {
      next.set(el.dataset.flip!, { x: el.offsetLeft, y: el.offsetTop, el });
    }
    return next;
  };

  useLayoutEffect(() => {
    const before = places.current;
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
            {
              duration: 260,
              easing: EASE,
              fill: "backwards",
            },
          );
        } else if (was.x !== x || was.y !== y) {
          el.animate([{ translate: `${was.x - x}px ${was.y - y}px` }, { translate: "0 0" }], {
            duration: 360,
            easing: EASE,
          });
        }
      }
    }
    places.current = new Map([...now].map(([k, { x, y }]) => [k, { x, y }]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the order changes
  }, [order]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      places.current = new Map([...read()].map(([k, { x, y }]) => [k, { x, y }]));
    });
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new list element per view
  }, [view]);
}

function Availability({ stock }: { stock: number }) {
  if (stock === 0) return <T k="stock.out" />;
  if (stock <= 3) return <T k="stock.few" vars={{ count: stock }} />;
  return null;
}

/** The two corner actions: the filled heart (remove from this list) and "⋯" (options). */
function CornerActions({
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
  const t = useT();
  const square =
    "grid size-8 place-items-center border border-[#171714] bg-[#f3f0e7] text-[#171714] transition-[background-color] duration-(--motion-fast) ease-page hover:bg-[#e6e1d4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714] disabled:opacity-50";
  return (
    <div className="relative z-10 flex gap-1">
      <button
        type="button"
        onClick={onOptions}
        aria-haspopup="dialog"
        aria-label={t("wishPage.options", { title: item.book.title })}
        title={t("wishPage.optionsShort")}
        className={cn(square, SECONDARY)}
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
        className={square}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-4 text-[#b8321f]">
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

function SavedCard({
  item,
  list,
  priority,
  onRemove,
  onOptions,
}: {
  item: WishlistItem;
  list: WishlistList;
  priority: boolean;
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
      <div className="relative aspect-[5/6] bg-(--soft) transition-[background-color] duration-(--motion-hover) ease-page group-focus-within/saved:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)] group-hover/saved:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)]">
        <div className="absolute inset-x-[12%] top-11 bottom-[5%]">
          <span className="absolute inset-0 block transition-[translate] duration-(--motion-hover) ease-page group-focus-within/saved:-translate-y-1 group-hover/saved:-translate-y-1 motion-reduce:translate-none">
            <BookCover
              title={book.title}
              authorNames={book.authorNames}
              coverId={book.coverId}
              imageUrl={book.coverUrl}
              genreSlug={book.genre.slug}
              sizes="(min-width: 1280px) 220px, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 45vw"
              priority={priority}
              fit="contain"
              className="absolute inset-0 aspect-auto h-full"
            />
          </span>
        </div>
        <div className="absolute top-2 right-2">
          <CornerActions item={item} list={list} onRemove={onRemove} onOptions={onOptions} />
        </div>
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <div className="grid content-start gap-1">
          <h3
            className="line-clamp-2 text-[0.9375rem] leading-[1.25] font-semibold tracking-[-0.005em] text-ink"
            title={book.title}
          >
            <Link
              href={routes.book(book.slug)}
              className="underline decoration-transparent decoration-[1.5px] underline-offset-[3px] transition-[text-decoration-color] duration-(--motion-fast) group-hover/saved:decoration-current after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-offset-4 after:focus-visible:outline-ink"
            >
              {book.title}
            </Link>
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
                {item.anyFormat ? <T k="wishPage.anyFormat" /> : <T k={`format.${book.format}`} />}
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
        className="row-span-2 self-start p-1.5 sm:row-span-1"
      >
        <span className="block transition-[translate] duration-(--motion-hover) ease-page group-focus-within/saved:-translate-y-1 group-hover/saved:-translate-y-1 motion-reduce:translate-none">
          <BookCover
            title={book.title}
            authorNames={book.authorNames}
            coverId={book.coverId}
            imageUrl={book.coverUrl}
            genreSlug={book.genre.slug}
            sizes="72px"
          />
        </span>
      </div>

      <div className="grid min-w-0 content-center gap-0.5">
        <h3 className="truncate text-[0.9375rem] font-semibold text-ink" title={book.title}>
          <Link
            href={routes.book(book.slug)}
            className="underline decoration-transparent decoration-[1.5px] underline-offset-[3px] transition-[text-decoration-color] duration-(--motion-fast) group-hover/saved:decoration-current after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-offset-2 after:focus-visible:outline-ink"
          >
            {book.title}
          </Link>
        </h3>
        <p className="truncate text-[0.8125rem] text-ink-muted">{book.authorNames}</p>
        {item.note && (
          <p className="truncate font-editorial text-[0.9375rem] italic">“{item.note}”</p>
        )}
        <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-ink-muted">
          <span>
            {item.anyFormat ? <T k="wishPage.anyFormat" /> : <T k={`format.${book.format}`} />}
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
        <CornerActions item={item} list={list} onRemove={onRemove} onOptions={onOptions} />
      </div>
    </article>
  );
}

function ViewIcon({ view }: { view: View }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4">
      {view === "grid" ? (
        <path
          d="M2.5 2.5h4v4h-4zM9.5 2.5h4v4h-4zM2.5 9.5h4v4h-4zM9.5 9.5h4v4h-4z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      ) : (
        <path d="M2 3.5h12M2 8h12M2 12.5h12" fill="none" stroke="currentColor" strokeWidth="1.4" />
      )}
    </svg>
  );
}
