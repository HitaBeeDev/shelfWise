"use client";

import type { WishlistList } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { PANEL_ID } from "./collection-tabs.constants";
import { tabId } from "./tab-id";

export function ListTab({
  list,
  selected,
  onSelect,
}: {
  list: WishlistList;
  selected: boolean;
  onSelect: () => void;
}) {
  const t = useT();
  return (
    <button
      id={tabId(list.id)}
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls={PANEL_ID}
      tabIndex={selected ? 0 : -1}
      title={list.name}
      onClick={onSelect}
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
}
