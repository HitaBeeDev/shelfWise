"use client";

import type { WishlistList } from "@shelfwise/shared";
import { useRef, useState } from "react";

import { useLang } from "@/i18n/client/use-lang";
import { useFlip } from "@/lib/use-flip/use-flip";
import { cn } from "@/lib/utils";

import { BookOptionsDialog } from "../BookOptionsDialog/BookOptionsDialog";
import { type View } from "../collection/collection.types";
import { type Composition, compositionFor } from "../collection/composition-for";
import { type Sort, sortItems } from "../collection/sort-items";
import { GRID } from "./SavedBooks.constants";
import { SavedItem } from "./SavedItem";
import { useLeavingRemove } from "./use-leaving-remove";

interface SavedBooksProps {
  list: WishlistList;
  lists: WishlistList[];
  sort: Sort;
  view: View;
}

/**
 * Every book is one <li> keyed by its saved edition in one <ul>, so nothing remounts when
 * the composition changes and each book can glide to its new place (FLIP).
 */
export function SavedBooks({ list, lists, sort, view }: SavedBooksProps) {
  const lang = useLang();
  const containerRef = useRef<HTMLUListElement>(null);
  const items = sortItems(list.items, sort, lang);
  const composition: Composition | "list" = view === "list" ? "list" : compositionFor(items.length);
  const [editing, setEditing] = useState<{ id: string; open: boolean } | null>(null);
  const editingItem = editing && list.items.find((i) => i.productId === editing.id);
  const remove = useLeavingRemove(list.id, containerRef);

  useFlip(
    containerRef,
    items.map((i) => i.productId).join("|"),
    composition,
    composition === "list" ? "list" : "grid",
  );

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
            <SavedItem
              item={item}
              list={list}
              position={i}
              composition={composition}
              onRemove={() => remove(item)}
              onOptions={() => setEditing({ id: item.productId, open: true })}
            />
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
