"use client";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { WishlistDialog } from "@/components/account/wishlist/WishlistDialog/WishlistDialog";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { ApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";

import type { useDeleteHistory } from "./useDeleteHistory";

export function DeleteHistoryDialog({
  open,
  onClose,
  remove,
}: {
  open: boolean;
  onClose: () => void;
  remove: ReturnType<typeof useDeleteHistory>;
}) {
  const t = useT();
  const localize = useLocalizeMessage();
  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      title={t("data.deleteTitle")}
      description={t("data.deleteHistoryInfo")}
      footer={
        <>
          <button
            type="button"
            data-autofocus=""
            onClick={onClose}
            className={squareButton("quiet")}
          >
            {t("data.keep")}
          </button>
          <button
            type="button"
            onClick={() => remove.mutate()}
            disabled={remove.isPending}
            aria-busy={remove.isPending || undefined}
            className={cn(
              squareButton(),
              "border-danger text-danger hover:bg-danger hover:text-paper",
            )}
          >
            {remove.isPending ? t("data.deleting") : t("data.deleteHistory")}
          </button>
        </>
      }
    >
      {remove.isError && (
        <p role="alert" className="px-6 py-3 text-sm font-medium text-danger">
          {t("data.deleteFailed")}
          {remove.error instanceof ApiError ? `: ${localize(remove.error.message)}` : ""}
        </p>
      )}
    </WishlistDialog>
  );
}
