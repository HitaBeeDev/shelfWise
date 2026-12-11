"use client";

import { useId, useState } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { useAuth } from "@/components/providers/auth/use-auth";
import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { DeleteDialog } from "./DeleteDialog";

/**
 * The copy follows the API's actual deletion rules. Keep is the default focus.
 */
export function DeleteAccount() {
  const t = useT();
  const router = useLocalizedRouter();
  const toast = useToast();
  const { signOut } = useAuth();
  const formId = useId();
  const [dialog, setDialog] = useState({ open: false, key: 0 });

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-3">
        <p className="max-w-prose text-sm text-ink-muted">{t("settings.deleteInfo")}</p>
        <button
          type="button"
          onClick={() => setDialog((d) => ({ open: true, key: d.key + 1 }))}
          className={cn(
            squareButton(),
            "h-9 border-danger px-3 text-danger hover:bg-danger hover:text-paper",
          )}
        >
          {t("settings.deleteButton")}
        </button>
      </div>
      <DeleteDialog
        key={dialog.key}
        formId={formId}
        open={dialog.open}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
        onDeleted={async () => {
          await signOut();
          toast({ title: t("settings.deleted"), description: t("settings.deletedThanks") });
          router.replace(routes.home());
        }}
      />
    </>
  );
}
