"use client";

import type { ShelfEntry } from "@shelfwise/shared";
import type { FormEvent } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { WishlistDialog } from "@/components/account/wishlist/WishlistDialog/WishlistDialog";
import { useT } from "@/i18n/client/use-t";

import { useBookshelf } from "../../use-bookshelf/use-bookshelf";
import { Check } from "./Check";
import { ElsewhereBookFields } from "./edit-entry/ElsewhereBookFields";
import { entryChanges } from "./edit-entry/entry-changes";
import { ReadingFields } from "./edit-entry/ReadingFields";
import { TagsAndNotesFields } from "./edit-entry/TagsAndNotesFields";

interface EditEntryDialogProps {
  entry: ShelfEntry;
  open: boolean;
  onClose: () => void;
  onRemove: () => void;
}

export function EditEntryDialog({ entry, open, onClose, onRemove }: EditEntryDialogProps) {
  const t = useT();
  const shelf = useBookshelf();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = entryChanges(new FormData(event.currentTarget), entry);
    if (Object.keys(body).length === 0) return onClose();
    shelf.update.mutate({ id: entry.id, body }, { onSuccess: onClose });
  };

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      kicker={entry.author}
      title={entry.title}
      description={t("journal.editTitle")}
    >
      <form
        key={`${entry.updatedAt}:${String(open)}`}
        onSubmit={submit}
        className="grid gap-3.5 px-6 py-4"
      >
        {entry.book === null && <ElsewhereBookFields entry={entry} />}
        <ReadingFields entry={entry} />
        <TagsAndNotesFields entry={entry} />
        <Check
          name="owned"
          defaultChecked={entry.owned}
          label={t("entry.ownCopy")}
          description={t(entry.bought ? "entry.ownBought" : "entry.ownElsewhere")}
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <button
            type="button"
            disabled={shelf.remove.isPending}
            onClick={() => {
              onClose();
              onRemove();
            }}
            className="mr-auto text-sm text-ink-muted underline-offset-4 transition-colors duration-(--motion-fast) hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {t("common.remove")}
          </button>
          <button type="button" onClick={onClose} className={squareButton("quiet")}>
            {t("common.cancel")}
          </button>
          <button type="submit" disabled={shelf.update.isPending} className={squareButton("ink")}>
            {t("common.save")}
          </button>
        </div>
      </form>
    </WishlistDialog>
  );
}
