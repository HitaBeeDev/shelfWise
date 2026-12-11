"use client";

import type { ShelfEntry } from "@shelfwise/shared";

import { DialogSection } from "@/components/account/wishlist/WishlistDialog/DialogSection";
import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { WishlistDialog } from "@/components/account/wishlist/WishlistDialog/WishlistDialog";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { downloadShelfCsv } from "./import-export/download-shelf-csv";
import { ImportSection } from "./import-export/ImportSection";

interface ImportExportDialogProps {
  open: boolean;
  onClose: () => void;
  entries: ShelfEntry[];
}

/** Exports in Goodreads' columns; imports ours or a Goodreads export. */
export function ImportExportDialog({ open, onClose, entries }: ImportExportDialogProps) {
  const t = useT();
  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      title={t("journal.ioTitle")}
      footer={
        <button
          type="button"
          onClick={onClose}
          className={cn(squareButton("ink"), "h-9 px-5 text-xs tracking-[0.06em] uppercase")}
        >
          {t("wishPage.done")}
        </button>
      }
    >
      <DialogSection label={t("journal.ioExport")}>
        <button
          type="button"
          disabled={entries.length === 0}
          onClick={() => downloadShelfCsv(entries)}
          className={cn(squareButton("outline"), "h-9 justify-self-start px-3 text-xs")}
        >
          {t("csv.export", { count: entries.length })}
        </button>
      </DialogSection>
      <ImportSection />
    </WishlistDialog>
  );
}
