"use client";

import type { SavedPaymentMethod } from "@shelfwise/shared";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { WishlistDialog } from "@/components/account/wishlist/WishlistDialog/WishlistDialog";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

interface RemoveMethodDialogProps {
  open: boolean;
  method: SavedPaymentMethod | null;
  failure: string | null;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function RemoveMethodDialog(props: RemoveMethodDialogProps) {
  const { open, method, failure, pending, onClose, onConfirm } = props;
  const t = useT();
  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      title={t("methods.removeTitle")}
      description={t("methods.removeHint")}
      footer={
        <>
          <button
            type="button"
            data-autofocus=""
            onClick={onClose}
            className={squareButton("quiet")}
          >
            {t("orderActions.keepIt")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            aria-busy={pending || undefined}
            className={cn(
              squareButton(),
              "border-danger text-danger hover:bg-danger hover:text-paper",
            )}
          >
            {pending ? t("methods.removing") : t("common.remove")}
          </button>
        </>
      }
    >
      {method && (
        <div className="grid gap-1 px-6 py-4 text-sm">
          <p className="font-medium tabular-nums">{method.label}</p>
          <p className="text-ink-muted">{method.holder}</p>
          {failure && (
            <p role="alert" className="mt-1 font-medium text-danger">
              {t("methods.removeFailed")}: {failure}
            </p>
          )}
        </div>
      )}
    </WishlistDialog>
  );
}
