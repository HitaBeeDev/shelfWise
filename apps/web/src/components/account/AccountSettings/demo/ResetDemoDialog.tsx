"use client";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { WishlistDialog } from "@/components/account/wishlist/WishlistDialog/WishlistDialog";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import type { useResetDemo } from "./use-reset-demo";

export function ResetDemoDialog({
  open,
  onClose,
  reset,
}: {
  open: boolean;
  onClose: () => void;
  reset: ReturnType<typeof useResetDemo>;
}) {
  const t = useT();
  const localize = useLocalizeMessage();
  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      size="form"
      title={t("demoReset.confirmTitle")}
      description={t("demoReset.confirmText")}
      footer={
        <>
          <button
            type="button"
            data-autofocus=""
            onClick={onClose}
            className={squareButton("quiet")}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={reset.isPending}
            aria-busy={reset.isPending || undefined}
            onClick={() => reset.mutate()}
            className={squareButton("ink")}
          >
            {t(reset.isPending ? "demoReset.resetting" : "demoReset.button")}
          </button>
        </>
      }
    >
      {reset.isError && (
        <p role="alert" className="px-6 py-4 text-sm text-danger">
          {localize(reset.error.message)}
        </p>
      )}
    </WishlistDialog>
  );
}
