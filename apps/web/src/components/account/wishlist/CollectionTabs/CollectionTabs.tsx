"use client";

import { type WishlistList, WISHLISTS_MAX } from "@shelfwise/shared";
import type { KeyboardEvent, ReactNode } from "react";

import { nextTabIndex } from "@/components/ui/next-tab-index";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { ListActions } from "./ListActions";
import { ListTab } from "./ListTab";
import { NewListButton } from "./NewListButton";
import { tabId } from "./tab-id";
import { useTabBlock } from "./use-tab-block";

interface CollectionTabsProps {
  lists: WishlistList[];
  current: WishlistList;
  onSelect: (listId: string) => void;
  onNew: () => void;
  onManage: () => void;
  tools?: ReactNode;
}

/** ARIA tabs pattern: arrow keys, Home and End move between lists, one tab stop. */
export function CollectionTabs({
  lists,
  current,
  onSelect,
  onNew,
  onManage,
  tools,
}: CollectionTabsProps) {
  const t = useT();
  const { rowRef, blockRef } = useTabBlock(current.id, lists);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const i = lists.findIndex((l) => l.id === current.id);
    const next = nextTabIndex(event.key, i, lists.length);
    if (next === null) return;
    event.preventDefault();
    const list = lists[next];
    if (!list) return;
    onSelect(list.id);
    document.getElementById(tabId(list.id))?.focus();
  };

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
          {lists.map((list) => (
            <ListTab
              key={list.id}
              list={list}
              selected={list.id === current.id}
              onSelect={() => onSelect(list.id)}
            />
          ))}
          <span aria-hidden className="w-6 shrink-0" />
        </div>
        {lists.length < WISHLISTS_MAX && <NewListButton onNew={onNew} />}
      </div>
      <ListActions current={current} tools={tools} onManage={onManage} />
    </div>
  );
}
