"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { useT } from "@/i18n/client/use-t";

import { actionArrow, stepAction } from "../checkout-styles";

export function BuyNowButton({ creating }: { creating: boolean }) {
  const t = useT();
  return (
    <div className="grid gap-2">
      <button
        type="submit"
        disabled={creating}
        aria-busy={creating || undefined}
        className={stepAction("lime")}
      >
        {t(creating ? "form.preparing" : "form.buyNow")}
        {creating ? (
          <span
            aria-hidden
            className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
          />
        ) : (
          <Arrow className={actionArrow} />
        )}
      </button>
      <p className="max-w-prose text-xs text-ink-muted">{t("form.buyNowNote")}</p>
    </div>
  );
}
