"use client";

import type { WishlistList } from "@shelfwise/shared";
import { useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { DeleteListControl } from "./manage-list/DeleteListControl";
import { ListPreferences } from "./manage-list/ListPreferences";
import { RenameListForm } from "./manage-list/RenameListForm";
import { squareButton } from "./WishlistDialog/square-button";
import { WishlistDialog } from "./WishlistDialog/WishlistDialog";

interface ManageListDialogProps {
  list: WishlistList;
  open: boolean;
  onClose: () => void;
}

/** Every change saves as it's made, so "Done" only closes. */
export function ManageListDialog({ list, open, onClose }: ManageListDialogProps) {
  const t = useT();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const close = () => {
    setConfirmDelete(false);
    onClose();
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
      <RenameListForm list={list} />
      <ListPreferences list={list} />
      {!list.isDefault && (
        <div className="grid gap-2.5 px-6 py-3 text-sm">
          <DeleteListControl
            list={list}
            confirming={confirmDelete}
            onConfirmingChange={setConfirmDelete}
            onDeleted={close}
          />
        </div>
      )}
    </WishlistDialog>
  );
}
