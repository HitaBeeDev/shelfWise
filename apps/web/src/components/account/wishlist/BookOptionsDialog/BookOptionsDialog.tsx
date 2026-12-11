"use client";

import type { WishlistItem, WishlistList } from "@shelfwise/shared";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist/use-wishlist";
import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";

import { WishlistDialog } from "../WishlistDialog/WishlistDialog";
import { BookOptionsFooter } from "./BookOptionsFooter";
import { EditionChoice } from "./EditionChoice";
import { MoveToList } from "./MoveToList";
import { NoteField } from "./NoteField";
import { useNoteDraft } from "./use-note-draft";

interface BookOptionsDialogProps {
  list: WishlistList;
  item: WishlistItem;
  lists: WishlistList[];
  open: boolean;
  onClose: () => void;
  onRemove: () => void;
}

/** Mounted per book (keyed), so the note field starts from the saved note. */
export function BookOptionsDialog({
  list,
  item,
  lists,
  open,
  onClose,
  onRemove,
}: BookOptionsDialogProps) {
  const wishlist = useWishlist();
  const t = useT();
  const format = useFormat();
  const pending = list.id === "pending";
  const draft = useNoteDraft(item.note ?? "", (note) =>
    wishlist.setNote(list.id, item.productId, note),
  );
  const close = () => {
    draft.save();
    onClose();
  };

  return (
    <WishlistDialog
      open={open}
      onClose={close}
      kicker={item.book.authorNames}
      title={item.book.title}
      description={t("wishPage.onList", { list: list.name, date: format.shortDate(item.addedAt) })}
      footer={
        <BookOptionsFooter
          removeLabel={t("wishItem.remove", { title: item.book.title, list: list.name })}
          disabled={pending}
          onRemove={() => {
            onClose();
            onRemove();
          }}
          onDone={close}
        />
      }
    >
      <EditionChoice
        item={item}
        disabled={pending}
        onChange={(anyFormat) => wishlist.setAnyFormat(list.id, item.productId, anyFormat)}
      />
      <NoteField draft={draft} disabled={pending} />
      <MoveToList
        title={item.book.title}
        others={lists.filter((l) => l.id !== list.id && l.id !== "pending")}
        disabled={pending}
        onMove={(to) => {
          draft.save();
          onClose();
          wishlist.moveItem(list.id, item.productId, to);
        }}
      />
    </WishlistDialog>
  );
}
