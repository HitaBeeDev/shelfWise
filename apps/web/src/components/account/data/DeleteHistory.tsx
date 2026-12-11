"use client";

import { useState } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { DeleteHistoryDialog } from "./DeleteHistoryDialog";
import { useDeleteHistory } from "./useDeleteHistory";

/**
 * Clears viewed books and "Not interested" marks, on the account and in this browser;
 * settings, orders and lists stay.
 */
export function DeleteHistory() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const remove = useDeleteHistory(() => setOpen(false));

  return (
    <section
      aria-labelledby="delete-history"
      className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-3 border-y border-line py-4"
    >
      <div className="grid gap-1">
        <h2 id="delete-history" className="font-medium">
          {t("data.deleteHistory")}
        </h2>
        <p className="max-w-prose text-sm text-ink-muted">{t("data.deleteHistoryInfo")}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          remove.reset();
          setOpen(true);
        }}
        className={cn(
          squareButton(),
          "h-9 border-danger px-3 text-danger hover:bg-danger hover:text-paper",
        )}
      >
        {t("data.deleteShort")}
      </button>
      <DeleteHistoryDialog open={open} onClose={() => setOpen(false)} remove={remove} />
    </section>
  );
}
