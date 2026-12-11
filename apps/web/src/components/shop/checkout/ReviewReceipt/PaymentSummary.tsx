"use client";

import { amountDue, type OrderTotals } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useT } from "@/i18n/client/use-t";

export function PaymentSummary({ totals }: { totals: OrderTotals }) {
  const t = useT();
  const due = amountDue(totals);
  return (
    <>
      {totals.giftCardCents > 0 && (
        <span className="block">
          {t("review.paymentGiftCards", { amount: formatCents(totals.giftCardCents) })}
        </span>
      )}
      <span className="block">
        {due > 0
          ? t("review.paymentNext", { amount: formatCents(due) })
          : t("review.paymentCovered")}
      </span>
    </>
  );
}
