"use client";

import type { GiftClaim } from "@shelfwise/shared";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client/use-t";

interface ClaimedBadgeProps {
  claim: GiftClaim;
  mine: boolean;
  pending: boolean;
  onUndo: () => void;
}

export function ClaimedBadge({ claim, mine, pending, onUndo }: ClaimedBadgeProps) {
  const t = useT();
  return (
    <div className="relative z-10 flex flex-wrap items-center gap-x-2 gap-y-1">
      <Badge variant="success">
        {mine
          ? t("gift.youBought")
          : claim.buyerName
            ? t("gift.boughtBy", { name: claim.buyerName })
            : t("gift.alreadyBought")}
      </Badge>
      {mine && (
        <Button type="button" variant="link" size="sm" disabled={pending} onClick={onUndo}>
          {t("common.undo")}
        </Button>
      )}
    </div>
  );
}
