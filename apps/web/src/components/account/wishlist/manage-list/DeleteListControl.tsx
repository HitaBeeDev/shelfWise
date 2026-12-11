"use client";

import type { WishlistList } from "@shelfwise/shared";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist/use-wishlist";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { squareButton } from "../WishlistDialog/square-button";

interface DeleteListControlProps {
  list: WishlistList;
  confirming: boolean;
  onConfirmingChange: (confirming: boolean) => void;
  onDeleted: () => void;
}

export function DeleteListControl({
  list,
  confirming,
  onConfirmingChange,
  onDeleted,
}: DeleteListControlProps) {
  const t = useT();
  const wishlist = useWishlist();
  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => onConfirmingChange(true)}
        className="justify-self-start text-sm text-ink-muted underline-offset-4 transition-colors duration-(--motion-fast) hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {t("wishList.delete")}
      </button>
    );
  }
  return (
    <>
      <p role="alert" className="text-ink">
        {t(
          list.items.length === 1 ? "wishList.deleteConfirm.one" : "wishList.deleteConfirm.other",
          {
            name: list.name,
            count: list.items.length,
          },
        )}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            wishlist.deleteList(list.id);
            onDeleted();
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
          onClick={() => onConfirmingChange(false)}
          className={cn(squareButton("quiet"), "h-9")}
        >
          {t("orderActions.keepIt")}
        </button>
      </div>
    </>
  );
}
