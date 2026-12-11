import { PAYMENT_METHOD_INFO, type PaymentMethod } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import type { TFunction } from "@/i18n/messages/messages.types";

export function payButtonLabel(
  t: TFunction,
  method: PaymentMethod | null,
  payVerb: "pay" | "buy",
  amountCents: number,
) {
  if (method === "paypal" || method === "klarna") {
    return t("pay.continueTo", { provider: PAYMENT_METHOD_INFO[method].label });
  }
  if (method === "apple_pay" || method === "google_pay") {
    return t(payVerb === "buy" ? "pay.buyWith" : "pay.payWith", {
      wallet: PAYMENT_METHOD_INFO[method].label,
    });
  }
  return t(payVerb === "buy" ? "pay.buyFor" : "pay.pay", { amount: formatCents(amountCents) });
}
