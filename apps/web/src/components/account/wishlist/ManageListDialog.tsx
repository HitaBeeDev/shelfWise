"use client";

import type { WishlistList } from "@shelfwise/shared";
import { WISHLIST_NAME_MAX } from "@shelfwise/shared";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { useToast } from "@/components/ui/Toast";
import { useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { isShared } from "./collection";
import { PreferenceRow } from "./PreferenceRow";
import { DialogSection, squareButton, squareField, WishlistDialog } from "./WishlistDialog";

/** How long "Renamed" stays on the button after the API has the new name. */
const CONFIRM_MS = 1600;

type RenameState = "idle" | "saving" | "saved";

/**
 * ★ "Manage list.": everything about a list that isn't its books, as a compact settings
 * dialog. The list's name, rename (only when the name really changed: saving, then
 * "Renamed"); Preferences as two rows with compact switches: email notifications (price
 * changes and back in stock) and sharing by link, whose line says what sharing shows and
 * whose link and "Copy link" exist only once the API has made the list shared. Delete
 * for every list but the main one, after a confirmation.
 *
 * Every change is saved as it is made, so "Done" only closes (the footer says so).
 * Nothing is turned on for the reader; a refused change returns to the saved state with
 * a toast (useWishlist).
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
  const [name, setName] = useState(list.name);
  const [rename, setRename] = useState<RenameState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ids = { name: useId(), prefs: useId() };
  const pending = list.id === "pending";
  const shared = isShared(list);
  const link =
    shared && list.shareToken && typeof window !== "undefined"
      ? `${window.location.origin}${routes.sharedWishlist(list.shareToken)}`
      : null;

  // The parent mounts a fresh dialog for each opening, so it starts from the saved name.
  useEffect(() => () => clearTimeout(timer.current), []);

  const trimmed = name.trim();
  const canRename = !pending && rename !== "saving" && trimmed !== "" && trimmed !== list.name;

  const close = () => {
    setConfirmDelete(false);
    onClose();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canRename) return;
    clearTimeout(timer.current);
    setRename("saving");
    try {
      await wishlist.renameList(list.id, trimmed);
      setName(trimmed);
      setRename("saved");
      timer.current = setTimeout(() => setRename("idle"), CONFIRM_MS);
    } catch {
      // Refused (a name already taken, say): the toast says why; the name stays to fix.
      setRename("idle");
    }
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
      heading="plain"
      title={t("wishPage.manageTitle")}
      subtitle={list.name}
      footer={
        <>
          <p className="mr-auto text-xs text-ink-muted">{t("wishPage.autosave")}</p>
          <button
            type="button"
            onClick={close}
            className={cn(squareButton("ink"), "h-9 px-5 text-xs tracking-[0.06em] uppercase")}
          >
            {t("wishPage.done")}
          </button>
        </>
      }
    >
      <DialogSection label={<label htmlFor={ids.name}>{t("wishPage.listName")}</label>}>
        <form onSubmit={(e) => void submit(e)} noValidate className="flex gap-2">
          <input
            id={ids.name}
            name="name"
            value={name}
            onChange={(e) => {
              setName(e.currentTarget.value);
              if (rename === "saved") setRename("idle");
            }}
            maxLength={WISHLIST_NAME_MAX}
            aria-invalid={trimmed === "" || undefined}
            disabled={pending}
            autoComplete="off"
            className={squareField}
          />
          <button
            type="submit"
            disabled={!canRename}
            aria-live="polite"
            className={cn(
              squareButton("outline"),
              "min-w-[6.5rem] disabled:border-ink/25 disabled:text-ink-muted disabled:opacity-100 disabled:hover:bg-transparent",
            )}
          >
            {rename === "saving" ? (
              t("wishPage.renaming")
            ) : rename === "saved" ? (
              <>
                <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
                  <path
                    d="M3 8.5l3.2 3L13 4.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="square"
                  />
                </svg>
                {t("wishPage.renamedOk")}
              </>
            ) : (
              t("wishList.rename")
            )}
          </button>
        </form>
      </DialogSection>

      <section aria-labelledby={ids.prefs} className="grid px-6 pt-3.5 pb-1">
        <h3
          id={ids.prefs}
          className="text-[0.6875rem] font-semibold tracking-[0.08em] text-ink-muted uppercase"
        >
          {t("wishPage.preferences")}
        </h3>
        <div className="grid divide-y divide-line">
          <PreferenceRow
            title={t("wishPage.pref.emails")}
            description={t("wishPage.pref.emailsHint")}
            checked={list.notify}
            onChange={(on) => wishlist.notifyList(list.id, on)}
            disabled={pending}
          />
          <PreferenceRow
            title={t("wishPage.pref.share")}
            description={t(shared ? "wishPage.pref.shared" : "wishPage.pref.private")}
            checked={shared}
            onChange={(on) => wishlist.shareList(list.id, on)}
            disabled={pending}
          >
            {link && (
              <div className="flex gap-2">
                <input
                  readOnly
                  value={link}
                  aria-label={t("wishList.shareLink")}
                  onFocus={(e) => e.currentTarget.select()}
                  className={cn(squareField, "h-9 font-mono text-xs")}
                />
                <button
                  type="button"
                  onClick={() => void copy()}
                  className={cn(squareButton("outline"), "h-9 px-3 text-xs")}
                >
                  {t("wishPage.copyLink")}
                </button>
              </div>
            )}
          </PreferenceRow>
        </div>
      </section>

      {!list.isDefault && (
        <div className="grid gap-2.5 px-6 py-3 text-sm">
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
                    "h-9 border-danger text-danger hover:bg-danger hover:text-paper",
                  )}
                >
                  {t("common.delete")}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className={cn(squareButton("quiet"), "h-9")}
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
