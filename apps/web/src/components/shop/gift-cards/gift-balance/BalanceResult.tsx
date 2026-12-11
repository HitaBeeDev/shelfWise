"use client";

import type { GiftCardBalance } from "@shelfwise/shared";

import { GIFT_CARD_STATUS } from "@/components/account/gift-card-wallet/gift-card-status";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Badge } from "@/components/ui/Badge";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";

export function BalanceResult({ balance }: { balance: GiftCardBalance }) {
  const t = useT();
  const rich = useRich();
  return (
    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink">
      <span className="font-mono">•••• {balance.last4}</span>
      <Badge variant={GIFT_CARD_STATUS[balance.status].tone}>
        {t(GIFT_CARD_STATUS[balance.status].label)}
      </Badge>
      <span>
        {rich(
          "giftBalance.left",
          { b: <strong className="tabular-nums" /> },
          {
            balance: formatCents(balance.balanceCents),
            initial: formatCents(balance.initialCents),
            date: balance.expiresOn,
          },
        )}
      </span>
    </p>
  );
}
