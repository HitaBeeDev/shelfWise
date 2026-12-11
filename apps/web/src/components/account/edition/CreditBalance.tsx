"use client";

import type { GiftCardWallet } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useT } from "@/i18n/client/use-t";

import { RollingValue } from "./motion/RollingValue";

export function CreditBalance({ wallet }: { wallet: GiftCardWallet }) {
  const t = useT();
  const active = wallet.cards.filter((c) => c.status === "ACTIVE" && c.balanceCents > 0).length;
  return (
    <>
      <p className="text-[clamp(2.125rem,1.8rem+0.9vw,2.5rem)] leading-none font-normal tracking-[-0.035em] tabular-nums">
        <RollingValue value={formatCents(wallet.storeCreditCents)} />
      </p>
      <p className="text-sm">
        {wallet.storeCreditCents > 0
          ? t(active === 1 ? "overview.creditCards.one" : "overview.creditCards.other", {
              count: active,
            })
          : t("edition.credit.none")}
      </p>
    </>
  );
}
