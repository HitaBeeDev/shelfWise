"use client";

import type { WishlistList } from "@shelfwise/shared";

import type { View } from "../collection/collection.types";
import type { Sort } from "../collection/sort-items";
import { PANEL_ID } from "../CollectionTabs/collection-tabs.constants";
import { tabId } from "../CollectionTabs/tab-id";
import { EmptyCollection } from "../EmptyCollection";
import { SavedBooks } from "../SavedBooks/SavedBooks";

interface CollectionPanelProps {
  currentId: string;
  shown: WishlistList;
  lists: WishlistList[];
  leaving: boolean;
  sort: Sort;
  view: View;
}

export function CollectionPanel({
  currentId,
  shown,
  lists,
  leaving,
  sort,
  view,
}: CollectionPanelProps) {
  const empty = shown.items.length === 0;
  return (
    <div
      id={PANEL_ID}
      role="tabpanel"
      aria-labelledby={tabId(currentId)}
      aria-busy={leaving ? true : undefined}
      className="pt-4 lg:pt-5"
    >
      <div
        // A new element for each list, and when a list turns empty or gets its first
        // book, so each arrival rises in; the leaving one fades first.
        key={`${shown.id}:${empty ? "empty" : "books"}`}
        data-wl-in={leaving ? undefined : ""}
        data-wl-out={leaving ? "" : undefined}
      >
        {empty ? (
          <EmptyCollection isDefault={shown.isDefault} />
        ) : (
          <SavedBooks list={shown} lists={lists} sort={sort} view={view} />
        )}
      </div>
    </div>
  );
}
