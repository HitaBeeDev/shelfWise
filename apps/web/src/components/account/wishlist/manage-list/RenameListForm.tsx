"use client";

import { WISHLIST_NAME_MAX, type WishlistList } from "@shelfwise/shared";
import { useId } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { DialogSection } from "../WishlistDialog/DialogSection";
import { squareButton } from "../WishlistDialog/square-button";
import { squareField } from "../WishlistDialog/WishlistDialog.constants";
import { useListRename } from "./use-list-rename";

export function RenameListForm({ list }: { list: WishlistList }) {
  const t = useT();
  const id = useId();
  const { name, trimmed, rename, canRename, submit, change } = useListRename(list);
  return (
    <DialogSection label={<label htmlFor={id}>{t("wishPage.listName")}</label>}>
      <form onSubmit={(e) => void submit(e)} noValidate className="flex gap-2">
        <input
          id={id}
          name="name"
          value={name}
          onChange={(e) => change(e.currentTarget.value)}
          maxLength={WISHLIST_NAME_MAX}
          aria-invalid={trimmed === "" || undefined}
          disabled={list.id === "pending"}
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
          {rename === "saving" && t("wishPage.renaming")}
          {rename === "saved" && (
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
          )}
          {rename === "idle" && t("wishList.rename")}
        </button>
      </form>
    </DialogSection>
  );
}
