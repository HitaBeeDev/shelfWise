"use client";

import type { GiftCardPurchaseResponse } from "@shelfwise/shared";

import { DemoPayment } from "@/components/shop/checkout/demo/DemoPayment/DemoPayment";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";

import type { Details } from "./GiftStudio.types";
import { reduced } from "./reduced";

interface PaymentPanelProps {
  id: string;
  details: Details;
  onBought: (card: NonNullable<GiftCardPurchaseResponse["card"]>) => void;
  onClose: () => void;
}

export function PaymentPanel({ id, details, onBought, onClose }: PaymentPanelProps) {
  const t = useT();
  return (
    <div id={id} className="grid scroll-mt-28 gap-4 bg-paper p-5 text-ink">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-lg font-semibold">{t("giftShop.payment")}</h3>
        <button
          type="button"
          onClick={onClose}
          className="text-[0.8125rem] text-ink-muted underline decoration-ink/25 underline-offset-4 hover:text-ink hover:decoration-ink"
        >
          {t("giftShop.change")}
        </button>
      </div>
      <p className="text-xs text-ink-muted">{t("giftShop.demo")}</p>
      <DemoPayment
        amountCents={details.amountCents}
        email={details.purchaserEmail}
        holderName={details.senderName}
        payVerb="buy"
        confirm={async (payment) => {
          const res = await endpoint("giftCards.purchase", {
            body: { ...details, message: details.message || undefined, payment },
          });
          if (res.status === "succeeded" && res.card) {
            onBought(res.card);
            window.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
          }
          return res;
        }}
        onSucceeded={onClose}
      />
    </div>
  );
}
