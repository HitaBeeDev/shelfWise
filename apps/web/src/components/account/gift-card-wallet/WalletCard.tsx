"use client";

import type { GiftCardWallet } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client/use-t";

import { GIFT_CARD_STATUS } from "./gift-card-status";

interface WalletCardProps {
  card: GiftCardWallet["cards"][number];
  removing: boolean;
  onRemove: () => void;
}

export function WalletCard({ card, removing, onRemove }: WalletCardProps) {
  const t = useT();
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-surface p-4">
      <div className="grid gap-0.5">
        <p className="flex items-center gap-2 font-medium">
          <span className="font-mono">{t("wallet.card", { last4: card.last4 })}</span>
          <Badge variant={GIFT_CARD_STATUS[card.status].tone}>
            {t(GIFT_CARD_STATUS[card.status].label)}
          </Badge>
        </p>
        <p className="text-sm text-ink-muted">
          {t("wallet.left", {
            balance: formatCents(card.balanceCents),
            initial: formatCents(card.initialCents),
            date: card.expiresOn,
          })}
        </p>
      </div>
      <Button variant="ghost" size="sm" loading={removing} onClick={onRemove}>
        {t("common.remove")}
      </Button>
    </li>
  );
}
