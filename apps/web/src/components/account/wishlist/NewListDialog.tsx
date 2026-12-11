"use client";

import { type FormEvent, useState } from "react";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist/use-wishlist";
import { useT } from "@/i18n/client/use-t";

import { ListNameField } from "./new-list/ListNameField";
import { squareButton } from "./WishlistDialog/square-button";
import { WishlistDialog } from "./WishlistDialog/WishlistDialog";

export function NewListDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (listId: string) => void;
}) {
  const t = useT();
  const wishlist = useWishlist();
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);

  const close = () => {
    setInvalid(false);
    onClose();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const raw = new FormData(form).get("name");
    const name = typeof raw === "string" ? raw.trim() : "";
    if (!name) {
      setInvalid(true);
      form.querySelector("input")?.focus();
      return;
    }
    setBusy(true);
    try {
      const list = await wishlist.createList(name);
      form.reset();
      setInvalid(false);
      onCreated(list.id);
    } catch {
      // The toast says why; the name stays to be fixed.
    } finally {
      setBusy(false);
    }
  };

  return (
    <WishlistDialog
      open={open}
      onClose={close}
      kicker={t("wishPage.newKicker")}
      title={t("wishPage.newTitle")}
      description={t("wishPage.newHint")}
    >
      {/* A fresh form each time it opens (empty, focus in the field); it stays in place
          while the dialog fades out. */}
      <form
        key={String(open)}
        onSubmit={(e) => void submit(e)}
        noValidate
        className="grid gap-3 px-6 py-3.5"
      >
        <ListNameField invalid={invalid} onEdit={() => invalid && setInvalid(false)} />
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={close} className={squareButton("quiet")}>
            {t("common.cancel")}
          </button>
          <button type="submit" disabled={busy} className={squareButton("ink")}>
            {busy ? t("wishPage.creating") : t("wishView.create")}
          </button>
        </div>
      </form>
    </WishlistDialog>
  );
}
