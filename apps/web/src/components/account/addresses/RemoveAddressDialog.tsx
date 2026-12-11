"use client";

import type { SavedAddress } from "@shelfwise/shared";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { WishlistDialog } from "@/components/account/wishlist/WishlistDialog/WishlistDialog";
import { AddressBlock } from "@/components/shop/AddressBlock";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { useConfirmAction } from "./useConfirmAction";

interface RemoveAddressDialogProps {
  open: boolean;
  address: SavedAddress | null;
  othersRemain: boolean;
  onClose: () => void;
  onConfirm: () => Promise<unknown>;
}

/**
 * Removing the default says the API hands it to the newest remaining address. A refusal
 * keeps the dialog open with the reason.
 */
export function RemoveAddressDialog({
  open,
  address,
  othersRemain,
  onClose,
  onConfirm,
}: RemoveAddressDialogProps) {
  const t = useT();
  const { busy, failed, confirm } = useConfirmAction(onConfirm);

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      title={t("addresses.removeTitle")}
      description={
        address?.isDefault && othersRemain ? t("addresses.removeDefaultHint") : undefined
      }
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
            onClick={() => void confirm()}
            disabled={busy}
            aria-busy={busy || undefined}
            className={cn(
              squareButton(),
              "border-danger text-danger hover:bg-danger hover:text-paper",
            )}
          >
            {busy ? t("addresses.removing") : t("common.remove")}
          </button>
        </>
      }
    >
      {address && (
        <div className="grid gap-2 px-6 py-4 text-sm">
          <p className="font-medium">{address.label ?? t("addresses.address")}</p>
          <AddressBlock address={address} className="leading-relaxed text-ink-muted" />
          {failed && (
            <p role="alert" className="font-medium text-danger">
              {t("addresses.deleteFailed")}
            </p>
          )}
        </div>
      )}
    </WishlistDialog>
  );
}
