"use client";

import type { FormEvent } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { WishlistDialog } from "@/components/account/wishlist/WishlistDialog/WishlistDialog";
import { useT } from "@/i18n/client/use-t";

import { useBookshelf } from "../../use-bookshelf/use-bookshelf";
import { BookFields } from "./add-book/BookFields";
import { newEntryFromForm } from "./add-book/new-entry-from-form";
import { StatusField } from "./add-book/StatusField";
import { Check } from "./Check";

export function AddBookDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const shelf = useBookshelf();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    shelf.add.mutate(newEntryFromForm(new FormData(form)), {
      onSuccess: () => {
        form.reset();
        onClose();
      },
    });
  };

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      title={t("journal.addTitle")}
      subtitle={t("journal.addHint")}
    >
      <form key={String(open)} onSubmit={submit} className="grid gap-3.5 px-6 py-4">
        <BookFields />
        <StatusField />
        <Check name="owned" defaultChecked label={t("entry.ownCopy")} />
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={squareButton("quiet")}>
            {t("common.cancel")}
          </button>
          <button type="submit" disabled={shelf.add.isPending} className={squareButton("ink")}>
            {t("elsewhere.add")}
          </button>
        </div>
      </form>
    </WishlistDialog>
  );
}
