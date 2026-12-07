"use client";

import type { WishlistItem, WishlistList } from "@shelfwise/shared";
import { WISHLIST_NOTE_MAX } from "@shelfwise/shared";
import { useId, useRef, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { useFormat, useT } from "@/i18n/client";
import { otherFormats } from "@/lib/wishlist";

import { DialogSection, squareButton, squareField, WishlistDialog } from "./WishlistDialog";

/** The square native select of the collection (keyboard and mobile pickers for free). */
const SELECT =
  "h-10 w-full appearance-none border border-ink/40 bg-transparent pr-9 pl-3 text-sm text-ink transition-[border-color] duration-(--motion-fast) hover:border-ink focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

function Chevron() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
    >
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * ★ A saved book's options (what sat under every card before, now one tap away so the
 * covers lead): which edition counts (this one, or the title in any format, with the
 * other formats' prices), the reader's note (saved on leaving the field, Enter, or
 * closing), moving it to another list, and removing it from this one.
 *
 * Mounted per book (keyed), so the note field starts from the saved note.
 */
export function BookOptionsDialog({
  list,
  item,
  lists,
  open,
  onClose,
  onRemove,
}: {
  list: WishlistList;
  item: WishlistItem;
  lists: WishlistList[];
  open: boolean;
  onClose: () => void;
  /** Takes the book off this list (the collection animates it out first). */
  onRemove: () => void;
}) {
  const wishlist = useWishlist();
  const t = useT();
  const format = useFormat();
  const [note, setNote] = useState(item.note ?? "");
  const ids = { edition: useId(), note: useId(), move: useId() };
  const others = lists.filter((l) => l.id !== list.id && l.id !== "pending");
  const otherOptions = otherFormats(item);
  const pending = list.id === "pending";

  // Leaving the field and closing both save: the second one is not sent again.
  const saved = useRef(item.note ?? "");
  const saveNote = () => {
    if (note.trim() === saved.current.trim()) return;
    saved.current = note;
    wishlist.setNote(list.id, item.productId, note);
  };
  const close = () => {
    saveNote();
    onClose();
  };

  return (
    <WishlistDialog
      open={open}
      onClose={close}
      kicker={item.book.authorNames}
      title={item.book.title}
      description={t("wishPage.onList", {
        list: list.name,
        date: format.shortDate(item.addedAt),
      })}
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRemove();
            }}
            disabled={pending}
            aria-label={t("wishItem.remove", { title: item.book.title, list: list.name })}
            className="mr-auto text-sm text-ink-muted underline-offset-4 transition-colors duration-(--motion-fast) hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {t("common.remove")}
          </button>
          <button type="button" onClick={close} className={squareButton("ink")}>
            {t("wishPage.done")}
          </button>
        </>
      }
    >
      <DialogSection label={<label htmlFor={ids.edition}>{t("wishPage.edition")}</label>}>
        <div className="relative">
          <select
            id={ids.edition}
            value={item.anyFormat ? "any" : "this"}
            disabled={pending}
            onChange={(e) =>
              wishlist.setAnyFormat(list.id, item.productId, e.currentTarget.value === "any")
            }
            className={SELECT}
          >
            <option value="this">{t("wishItem.this")}</option>
            <option value="any">{t("wishItem.any")}</option>
          </select>
          <Chevron />
        </div>
        {item.anyFormat && otherOptions.length > 0 && (
          <p className="text-sm text-ink-muted">
            {t("wishItem.showing", {
              others: otherOptions
                .map(
                  (f) =>
                    `${t(`format.${f.format}.label`)} ${formatCents(f.priceCents)}${f.stock > 0 ? "" : t("wishItem.soldOut")}`,
                )
                .join(", "),
            })}
          </p>
        )}
      </DialogSection>

      <DialogSection label={<label htmlFor={ids.note}>{t("wishPage.note")}</label>}>
        <input
          id={ids.note}
          value={note}
          maxLength={WISHLIST_NOTE_MAX}
          placeholder={t("wishItem.addNote")}
          disabled={pending}
          onChange={(e) => setNote(e.currentTarget.value)}
          onBlur={saveNote}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className={squareField}
        />
      </DialogSection>

      {others.length > 0 && (
        <DialogSection label={<label htmlFor={ids.move}>{t("wishPage.list")}</label>}>
          <div className="relative">
            <select
              id={ids.move}
              value=""
              disabled={pending}
              aria-label={t("wishItem.moveLabel", { title: item.book.title })}
              onChange={(e) => {
                const to = e.currentTarget.value;
                if (!to) return;
                saveNote();
                onClose();
                wishlist.moveItem(list.id, item.productId, to);
              }}
              className={SELECT}
            >
              <option value="">{t("wishItem.moveTo")}</option>
              {others.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <Chevron />
          </div>
        </DialogSection>
      )}
    </WishlistDialog>
  );
}
