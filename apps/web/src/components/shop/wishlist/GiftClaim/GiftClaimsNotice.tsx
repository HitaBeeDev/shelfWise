"use client";

import { useT } from "@/i18n/client/use-t";

import { useGiftClaims } from "../use-gift-claims/use-gift-claims";
import { EyeOffIcon } from "./EyeOffIcon";

/**
 */
export function GiftClaimsNotice({ shareToken, total }: { shareToken: string; total: number }) {
  const gifts = useGiftClaims(shareToken);
  const t = useT();
  if (!gifts.ready) return null;
  if (gifts.hidden) {
    return <p className="text-sm text-pretty text-ink-muted">{t("gift.ownList")}</p>;
  }
  if (total === 0) return null;
  const taken = gifts.claims.length;
  return (
    <div className="grid gap-1.5 text-sm text-pretty">
      <p className="text-ink-muted">
        {t("gift.buying")}
        {taken > 0 && (
          <>
            {" "}
            <span className="font-medium text-ink">{t("gift.taken", { taken, total })}</span>
          </>
        )}
      </p>
      {/* The promise that makes marking safe, on its own line. */}
      <p className="flex items-start gap-2 font-medium text-ink">
        <EyeOffIcon />
        {t("gift.secret")}
      </p>
    </div>
  );
}
