"use client";

import type { ShelfEntry } from "@shelfwise/shared";
import { useRef, useState } from "react";

import { type ShelfFilter } from "@/lib/bookshelf/bookshelf.types";
import { useFlip } from "@/lib/use-flip/use-flip";
import { cn } from "@/lib/utils";

import { compositionOf } from "../journal/composition-of";
import { orderFor } from "../journal/order-for";
import { EditEntryDialog } from "../JournalDialogs/EditEntryDialog";
import { BookFeature } from "./BookFeature";
import { BookTile } from "./BookTile";
import { GRID } from "./JournalBooks.constants";
import { useShelfMoves } from "./use-shelf-moves";

/**
 * No prices or shop buttons: the record is the point.
 */
export function JournalBooks({
  entries,
  view,
  onTag,
}: {
  entries: ShelfEntry[];
  view: ShelfFilter;
  onTag: (tag: string) => void;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const books = orderFor(entries, view);
  const composition = compositionOf(view, books.length);
  const [editing, setEditing] = useState<{ id: string; open: boolean } | null>(null);
  const editingEntry = editing && entries.find((e) => e.id === editing.id);

  const { move, remove } = useShelfMoves(listRef, view);
  useFlip(listRef, books.map((b) => b.id).join("|"), composition);

  return (
    <>
      <ul
        ref={listRef}
        data-journal-composition={composition}
        className={cn("relative", GRID[composition])}
      >
        {books.map((entry, i) => (
          <li key={entry.id} data-flip={entry.id}>
            {composition === "feature" ? (
              <BookFeature
                entry={entry}
                n={i + 1}
                onMove={(s) => void move(entry, s)}
                onEdit={() => setEditing({ id: entry.id, open: true })}
                onTag={onTag}
              />
            ) : (
              <BookTile
                entry={entry}
                roomy={composition === "gallery"}
                onMove={(s) => void move(entry, s)}
                onEdit={() => setEditing({ id: entry.id, open: true })}
              />
            )}
          </li>
        ))}
      </ul>
      {editingEntry && (
        <EditEntryDialog
          key={editingEntry.id}
          entry={editingEntry}
          open={editing?.open ?? false}
          onClose={() => setEditing((e) => e && { ...e, open: false })}
          onRemove={() => void remove(editingEntry)}
        />
      )}
    </>
  );
}
