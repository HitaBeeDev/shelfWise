"use client";

import type { WishlistItem, WishlistList } from "@shelfwise/shared";
import { WISHLIST_NOTE_MAX } from "@shelfwise/shared";
import { useId, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { Select } from "@/components/ui/Select";
import { otherFormats } from "@/lib/wishlist";

const added = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/**
 * Under a book on a wishlist (CHECKLIST 25.6): when it was added, its note (saved when
 * the field loses focus or on Enter), "Move to" another list, and "Remove" from this one.
 * Sits above the card's full-size link (`relative z-10`).
 */
export function WishlistItemControls({
  list,
  item,
  lists,
}: {
  list: WishlistList;
  item: WishlistItem;
  lists: WishlistList[];
}) {
  const wishlist = useWishlist();
  const [note, setNote] = useState(item.note ?? "");
  const noteId = useId();
  const moveId = useId();
  const formatId = useId();
  const otherOptions = otherFormats(item);
  const others = lists.filter((l) => l.id !== list.id && l.id !== "pending");

  const saveNote = () => {
    if (note.trim() !== (item.note ?? "")) wishlist.setNote(list.id, item.productId, note);
  };

  return (
    <div className="relative z-10 grid gap-2 pt-1">
      <p className="text-xs text-ink-muted">Added {added.format(new Date(item.addedAt))}</p>
      <label htmlFor={formatId} className="sr-only">
        Which edition of {item.book.title}
      </label>
      <Select
        id={formatId}
        value={item.anyFormat ? "any" : "this"}
        onChange={(e) =>
          wishlist.setAnyFormat(list.id, item.productId, e.currentTarget.value === "any")
        }
        className="[&_select]:h-8 [&_select]:text-xs"
      >
        <option value="this">This edition only</option>
        <option value="any">Any format</option>
      </Select>
      {item.anyFormat && otherOptions.length > 0 && (
        <p className="text-xs text-ink-muted">
          Showing the best format now. Also:{" "}
          {otherOptions
            .map(
              (f) =>
                `${f.format === "PAPERBACK" ? "Paperback" : "Hardcover"} ${formatCents(f.priceCents)}${f.stock > 0 ? "" : " (sold out)"}`,
            )
            .join(", ")}
        </p>
      )}
      <label htmlFor={noteId} className="sr-only">
        Note for {item.book.title}
      </label>
      <input
        id={noteId}
        value={note}
        maxLength={WISHLIST_NOTE_MAX}
        placeholder="Add a note"
        onChange={(e) => setNote(e.currentTarget.value)}
        onBlur={saveNote}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className="h-8 w-full rounded-sm border border-line bg-surface px-2 text-xs text-ink placeholder:text-ink-muted/80 focus-visible:border-ring focus-visible:outline-none"
      />
      <div className="flex items-center gap-2">
        {others.length > 0 && (
          <>
            <label htmlFor={moveId} className="sr-only">
              Move {item.book.title} to another list
            </label>
            <Select
              id={moveId}
              value=""
              onChange={(e) => {
                if (e.currentTarget.value) {
                  wishlist.moveItem(list.id, item.productId, e.currentTarget.value);
                }
              }}
              className="min-w-0 flex-1 [&_select]:h-8 [&_select]:text-xs"
            >
              <option value="">Move to…</option>
              {others.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </>
        )}
        <button
          type="button"
          onClick={() => wishlist.removeItem(list.id, item.productId)}
          aria-label={`Remove ${item.book.title} from ${list.name}`}
          className="ml-auto text-xs text-ink-muted underline-offset-2 hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
