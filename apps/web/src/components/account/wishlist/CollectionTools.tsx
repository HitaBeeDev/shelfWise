"use client";

import type { WishlistList } from "@shelfwise/shared";
import { useEffect, useRef, useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cartStore";

import { inStock, type Sort, SORTS, type View } from "./collection";

/** How long the result of "Add all" stays before the button rests again. */
const RESULT_MS = 1800;

/**
 * The collection's tools, on the same row as the lists: "Add all to cart", the order,
 * and grid or list. Only for a list with books.
 */
export function CollectionTools({
  list,
  sort,
  view,
  onSort,
  onView,
}: {
  list: WishlistList;
  sort: Sort;
  view: View;
  onSort: (sort: Sort) => void;
  onView: (view: View) => void;
}) {
  const t = useT();

  return (
    // Its own flex group from `sm`; on phones its pieces join the row they sit in.
    <div className="contents sm:flex sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
      <AddAll list={list} />
      <label className="relative flex h-10 items-center text-sm">
        <span className="sr-only">{t("wishPage.sort")}</span>
        <select
          value={sort}
          onChange={(e) => onSort(e.currentTarget.value as Sort)}
          className="h-10 appearance-none bg-transparent pr-6 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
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
            onClick={() => onView(v)}
            className="grid size-10 place-items-center text-ink-muted transition-colors duration-(--motion-fast) hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink aria-pressed:text-ink"
          >
            <ViewIcon view={v} />
          </button>
        ))}
      </div>
    </div>
  );
}

type Stage =
  { kind: "idle" } | { kind: "adding" } | { kind: "done"; added: number; failed: number };

/**
 * ★ "Add all to cart": the books on this list the cart can take now (in stock, and not
 * in it already: the cart never silently adds a second copy) with their total at
 * today's demo prices. While the cart answers it says "Adding…"; then, for a moment,
 * what really happened ("Added 3 books", or how many of them, when some were refused),
 * and rests again. With everything already in the cart it says so and waits. The books
 * stay on the list. Labels change by rising 4px into place (200ms).
 */
function AddAll({ list }: { list: WishlistList }) {
  const t = useT();
  const cart = useCartActions();
  // The cart itself (a stable object), read for which books are in it already.
  const cartNow = useCartStore((s) => s.cart);
  const [stage, setStage] = useState<Stage>({ kind: "idle" });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Only the labels a press brings rise in: on arrival the button simply shows.
  const [pressed, setPressed] = useState(false);

  const available = inStock(list);
  if (available.length === 0) return null;
  const inCart = new Set(cartNow?.items.map((i) => i.product.id));
  const eligible = available.filter((b) => !inCart.has(b.id));
  const total = formatCents(eligible.reduce((sum, b) => sum + b.priceCents, 0));

  const label =
    stage.kind === "adding"
      ? t("wishPage.addAll.adding")
      : stage.kind === "done"
        ? stage.failed === 0
          ? t(stage.added === 1 ? "wishPage.addAll.added.one" : "wishPage.addAll.added.other", {
              count: stage.added,
            })
          : t("wishPage.addAll.partial", {
              added: stage.added,
              count: stage.added + stage.failed,
            })
        : eligible.length === 0
          ? t("wishPage.addAll.inCart")
          : eligible.length === list.items.length
            ? t("wishList.addAll", { total })
            : eligible.length === available.length
              ? t("wishList.addInStock", { count: eligible.length, total })
              : t("wishPage.addAll.rest", { count: eligible.length, total });

  const run = async () => {
    if (stage.kind !== "idle" || eligible.length === 0) return;
    clearTimeout(timer.current);
    setPressed(true);
    setStage({ kind: "adding" });
    const result = await cart.addMany(eligible);
    setStage({ kind: "done", ...result });
    timer.current = setTimeout(() => setStage({ kind: "idle" }), RESULT_MS);
  };

  const allIn = stage.kind === "idle" && eligible.length === 0;
  const settled = stage.kind === "done" || allIn;

  return (
    <button
      type="button"
      onClick={() => void run()}
      disabled={stage.kind === "adding" || (stage.kind === "idle" && eligible.length === 0)}
      aria-live="polite"
      className={cn(
        "inline-flex h-10 basis-full items-center justify-center gap-2 overflow-hidden border border-ink px-4 text-xs font-medium tracking-[0.04em] text-ink uppercase sm:min-w-56 sm:basis-auto",
        "transition-[background-color,color,border-color] duration-200 ease-page",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink hover:enabled:bg-ink hover:enabled:text-paper",
        "disabled:cursor-default",
        allIn && "border-ink/30 text-ink-muted",
      )}
    >
      <span
        key={label}
        data-wl-label={pressed ? "" : undefined}
        className="inline-flex items-center gap-2"
      >
        {settled && (
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
            <path
              d="M3 8.5l3.2 3L13 4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="square"
            />
          </svg>
        )}
        {label}
      </span>
    </button>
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
