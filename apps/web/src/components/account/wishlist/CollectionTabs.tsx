"use client";

import type { WishlistList } from "@shelfwise/shared";
import { WISHLISTS_MAX } from "@shelfwise/shared";
import { type KeyboardEvent, type ReactNode, useCallback, useLayoutEffect, useRef } from "react";

import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { isShared } from "./collection";

export const tabId = (listId: string) => `wl-tab-${listId}`;
export const PANEL_ID = "wl-panel";

/**
 * ★ The collection's lists as rectangular editorial tabs: the list's real name and how
 * many books it holds. The current one is rich black; the others are plain type that
 * darkens on hover. One ink block travels under the names (shared layout, 280ms on the
 * page easing) and the names change colour with it, so choosing a list is immediate and
 * the block follows. Long names are cut with an ellipsis (the full name stays the tab's
 * name); many lists scroll sideways, fading at the edge.
 *
 * Tabs pattern: arrow keys, Home and End move between lists (and choose them), one tab
 * stop. "+ New list" follows the tabs while there's room for another list. On the same
 * row, to the right: the list's tools when it has books (add all, sort, view), then
 * whether it is Private or Shared, and "Manage". The groups wrap on narrow screens.
 */
export function CollectionTabs({
  lists,
  current,
  onSelect,
  onNew,
  onManage,
  tools,
}: {
  lists: WishlistList[];
  current: WishlistList;
  onSelect: (listId: string) => void;
  onNew: () => void;
  onManage: () => void;
  /** The chosen list's tools (add all, sort, view), when it has books. */
  tools?: ReactNode;
}) {
  const t = useT();
  const rowRef = useRef<HTMLDivElement>(null);
  const blockRef = useRef<HTMLSpanElement>(null);

  const measure = useCallback(() => {
    const block = blockRef.current;
    const tab = rowRef.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(current.id))}`);
    if (!block || !tab) return;
    // Written to the element (no re-render): a 1px block scaled to the tab's width.
    block.style.translate = `${tab.offsetLeft}px 0`;
    block.style.scale = `${tab.offsetWidth} 1`;
    block.style.opacity = "1";
    // Placed without travelling the first time; it glides from then on.
    if (!("placed" in block.dataset)) requestAnimationFrame(() => (block.dataset.placed = ""));
  }, [current.id]);

  useLayoutEffect(() => {
    measure();
    const tab = rowRef.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(current.id))}`);
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
    // Fonts arriving, names changing and the window resizing change the widths.
    const ro = new ResizeObserver(measure);
    if (rowRef.current) {
      ro.observe(rowRef.current);
      for (const el of rowRef.current.querySelectorAll("[role=tab]")) ro.observe(el);
    }
    return () => ro.disconnect();
  }, [measure, lists, current.id]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const i = lists.findIndex((l) => l.id === current.id);
    const next =
      event.key === "ArrowRight"
        ? (i + 1) % lists.length
        : event.key === "ArrowLeft"
          ? (i - 1 + lists.length) % lists.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? lists.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    const list = lists[next];
    if (!list) return;
    onSelect(list.id);
    document.getElementById(tabId(list.id))?.focus();
  };

  const shared = isShared(current);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line pt-3 pb-2.5 lg:pt-4">
      <div className="flex min-w-[min(100%,16rem)] basis-full items-center sm:flex-1 sm:basis-0">
        <div
          ref={rowRef}
          role="tablist"
          aria-label={t("wishView.lists")}
          onKeyDown={onKeyDown}
          className={cn(
            "relative flex min-w-0 overflow-x-auto",
            "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            "[mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)]",
          )}
        >
          <span
            ref={blockRef}
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-px origin-left bg-ink opacity-0 duration-[280ms] ease-page data-placed:transition-[translate,scale] motion-reduce:transition-none"
          />
          {lists.map((list) => {
            const selected = list.id === current.id;
            return (
              <button
                key={list.id}
                id={tabId(list.id)}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={PANEL_ID}
                tabIndex={selected ? 0 : -1}
                title={list.name}
                onClick={() => onSelect(list.id)}
                className={cn(
                  "relative flex h-10 max-w-64 shrink-0 items-center gap-5 px-4 text-sm",
                  "transition-colors duration-[280ms] ease-page motion-reduce:transition-none",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-vermilion",
                  selected ? "font-medium text-paper" : "text-ink-muted hover:text-ink",
                )}
              >
                <span className="truncate">{list.name}</span>
                <span className="text-xs tabular-nums opacity-75">
                  <span aria-hidden>{list.items.length}</span>
                  <span className="sr-only">
                    {t(list.items.length === 1 ? "wishPage.count.one" : "wishPage.count.other", {
                      count: list.items.length,
                    })}
                  </span>
                </span>
              </button>
            );
          })}
          <span aria-hidden className="w-6 shrink-0" />
        </div>
        {lists.length < WISHLISTS_MAX && (
          <button
            type="button"
            onClick={onNew}
            className="group/new relative h-10 shrink-0 px-3 text-sm font-medium text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
          >
            {t("wishView.new")}
            <span
              aria-hidden
              className="absolute inset-x-3 bottom-2 h-px origin-left scale-x-0 bg-ink transition-[scale] duration-(--motion-fast) ease-page group-hover/new:scale-x-100"
            />
          </button>
        )}
      </div>

      <div className="flex basis-full flex-wrap items-center gap-x-3 gap-y-2 sm:ml-auto sm:basis-auto sm:justify-end sm:gap-x-4">
        {tools}
        {tools && <span aria-hidden className="hidden h-6 w-px bg-line md:block" />}
        <p
          title={t(shared ? "wishPage.sharedState" : "wishPage.private")}
          className="ml-auto flex items-center gap-1.5 text-sm text-ink-muted sm:ml-0"
        >
          <PrivacyMark shared={shared} />
          <span className="max-sm:sr-only">
            {t(shared ? "wishPage.sharedState" : "wishPage.private")}
          </span>
        </p>
        <button
          type="button"
          onClick={onManage}
          aria-haspopup="dialog"
          aria-label={t("wishPage.manageLabel", { name: current.name })}
          className="inline-flex h-10 items-center gap-2 border border-ink px-3 text-sm font-medium text-ink transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:px-4"
        >
          <span className="max-sm:sr-only">{t("wishPage.manage")}</span>
          <svg aria-hidden viewBox="0 0 16 16" className="size-4">
            <circle cx="3.5" cy="8" r="1.1" fill="currentColor" />
            <circle cx="8" cy="8" r="1.1" fill="currentColor" />
            <circle cx="12.5" cy="8" r="1.1" fill="currentColor" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** A small lock (private) or link (shared) beside the state's word. */
function PrivacyMark({ shared }: { shared: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
      {shared ? (
        <path
          d="M6.5 9.5l3-3M7 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 014.5 9l1-1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      ) : (
        <>
          <rect
            x="3.5"
            y="7"
            width="9"
            height="6.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M5.5 7V5a2.5 2.5 0 015 0v2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </>
      )}
    </svg>
  );
}
