"use client";

import type { WishlistList } from "@shelfwise/shared";
import { WISHLIST_NAME_MAX } from "@shelfwise/shared";
import { type FormEvent, useId, useState } from "react";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { isShared } from "./collection";
import { DialogSection, squareButton, squareField, WishlistDialog } from "./WishlistDialog";

/**
 * ★ "Manage": everything about a list that isn't its books, out of the page's way.
 * Name (rename), Emails (restock and price changes, off until the reader turns them on),
 * Sharing (off until turned on; the link and Copy only exist while it is shared, and
 * turning it off makes the link stop working), and Delete for every list but the main
 * one, after a confirmation. Each switch is the API's own setting: nothing is turned on
 * for the reader, and a refused change rolls back with a toast (useWishlist).
 */
export function ManageListDialog({
  list,
  open,
  onClose,
}: {
  list: WishlistList;
  open: boolean;
  onClose: () => void;
}) {
  const t = useT();
  const wishlist = useWishlist();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const ids = { name: useId(), emails: useId(), sharing: useId(), error: useId() };
  const pending = list.id === "pending";
  const link =
    isShared(list) && list.shareToken && typeof window !== "undefined"
      ? `${window.location.origin}${routes.sharedWishlist(list.shareToken)}`
      : null;

  const close = () => {
    setConfirmDelete(false);
    setInvalid(false);
    onClose();
  };

  const rename = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const raw = new FormData(event.currentTarget).get("name");
    const name = typeof raw === "string" ? raw.trim() : "";
    if (!name) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    // The dialog's title changes once the API has the new name; a refusal is a toast.
    if (name !== list.name) wishlist.renameList(list.id, name);
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast({ title: t("wishList.copied"), variant: "success" });
    } catch {
      toast({ title: t("wishList.copyFailed"), description: link, variant: "error" });
    }
  };

  return (
    <WishlistDialog
      open={open}
      onClose={close}
      kicker={t("wishPage.manageKicker")}
      title={list.name}
      footer={
        <button type="button" onClick={close} className={squareButton("ink")}>
          {t("wishPage.done")}
        </button>
      }
    >
      <DialogSection label={t("wishPage.section.name")} id={ids.name}>
        {/* Keyed on the saved name: a rename elsewhere refreshes the field. */}
        <form key={list.name} onSubmit={rename} noValidate className="grid gap-2">
          <div className="flex gap-2">
            <input
              name="name"
              defaultValue={list.name}
              maxLength={WISHLIST_NAME_MAX}
              aria-labelledby={ids.name}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? ids.error : undefined}
              disabled={pending}
              autoComplete="off"
              className={squareField}
            />
            <button type="submit" disabled={pending} className={squareButton("outline")}>
              {t("wishList.rename")}
            </button>
          </div>
          {invalid && (
            <p id={ids.error} className="text-sm text-danger">
              {t("wishPage.nameRequired")}
            </p>
          )}
        </form>
      </DialogSection>

      <DialogSection label={t("wishPage.section.emails")} id={ids.emails}>
        <Switch
          checked={list.notify}
          onChange={(on) => wishlist.notifyList(list.id, on)}
          disabled={pending}
        >
          {t("wishList.notify")}
        </Switch>
        <p className="text-sm text-ink-muted">
          {t(list.notify ? "wishList.notifyOn" : "wishList.notifyOff")}
        </p>
      </DialogSection>

      <DialogSection label={t("wishPage.section.sharing")} id={ids.sharing}>
        <Switch
          checked={isShared(list)}
          onChange={(on) => wishlist.shareList(list.id, on)}
          disabled={pending}
        >
          {t("wishList.share")}
        </Switch>
        <p className="text-sm text-ink-muted">
          {t(isShared(list) ? "wishList.shared" : "wishList.private")}
        </p>
        {link && (
          <div className="flex gap-2">
            <input
              readOnly
              value={link}
              aria-label={t("wishList.shareLink")}
              onFocus={(e) => e.currentTarget.select()}
              className={cn(squareField, "font-mono text-xs")}
            />
            <button type="button" onClick={() => void copy()} className={squareButton("outline")}>
              {t("wishList.copy")}
            </button>
          </div>
        )}
      </DialogSection>

      {!list.isDefault && (
        <div className="grid gap-3 px-5 py-4 text-sm">
          {confirmDelete ? (
            <>
              <p role="alert" className="text-ink">
                {t(
                  list.items.length === 1
                    ? "wishList.deleteConfirm.one"
                    : "wishList.deleteConfirm.other",
                  { name: list.name, count: list.items.length },
                )}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    wishlist.deleteList(list.id);
                    close();
                  }}
                  className={cn(
                    squareButton(),
                    "border-danger text-danger hover:bg-danger hover:text-paper",
                  )}
                >
                  {t("common.delete")}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className={squareButton("quiet")}
                >
                  {t("orderActions.keepIt")}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="justify-self-start text-sm text-ink-muted underline-offset-4 transition-colors duration-(--motion-fast) hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {t("wishList.delete")}
            </button>
          )}
        </div>
      )}
    </WishlistDialog>
  );
}
