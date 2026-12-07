"use client";

import { WISHLIST_NAME_MAX } from "@shelfwise/shared";
import { type FormEvent, useId, useState } from "react";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { useT } from "@/i18n/client";

import { squareButton, squareField, WishlistDialog } from "./WishlistDialog";

/**
 * "+ New list": a name (required, trimmed, up to the API's limit) and the real create
 * call. On success the new tab appears and is selected; on failure the hook's toast says
 * why and the dialog stays open with what was typed. A new list starts private and
 * without emails, as the API makes it.
 */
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
  const fieldId = useId();
  const errorId = useId();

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
        <label htmlFor={fieldId} className="text-xs font-semibold tracking-[0.06em] uppercase">
          {t("wishList.name")}
        </label>
        <input
          id={fieldId}
          name="name"
          maxLength={WISHLIST_NAME_MAX}
          placeholder={t("wishView.placeholder")}
          autoComplete="off"
          data-autofocus=""
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          onChange={() => invalid && setInvalid(false)}
          className={squareField}
        />
        {invalid && (
          <p id={errorId} className="text-sm text-danger">
            {t("wishPage.nameRequired")}
          </p>
        )}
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
