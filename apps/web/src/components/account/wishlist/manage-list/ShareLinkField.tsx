"use client";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { squareButton } from "../WishlistDialog/square-button";
import { squareField } from "../WishlistDialog/WishlistDialog.constants";

export function ShareLinkField({ link }: { link: string }) {
  const t = useT();
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast({ title: t("wishList.copied"), variant: "success" });
    } catch {
      toast({ title: t("wishList.copyFailed"), description: link, variant: "error" });
    }
  };
  return (
    <div className="flex gap-2">
      <input
        readOnly
        value={link}
        aria-label={t("wishList.shareLink")}
        onFocus={(e) => e.currentTarget.select()}
        className={cn(squareField, "h-9 font-mono text-xs")}
      />
      <button
        type="button"
        onClick={() => void copy()}
        className={cn(squareButton("outline"), "h-9 px-3 text-xs")}
      >
        {t("wishPage.copyLink")}
      </button>
    </div>
  );
}
