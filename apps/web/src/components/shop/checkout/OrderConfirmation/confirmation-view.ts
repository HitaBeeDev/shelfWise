import type { CancelReason, OrderStatus } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";
import { routes } from "@/lib/routes";

import { PAID } from "./OrderConfirmation.constants";

export type ConfirmationView =
  | { kind: "processing"; title: string; text: string }
  | { kind: "paid"; title: string; text: string }
  | { kind: "problem"; title: string; text: string; action: { href: string; label: string } };

/**
 * Stripe's `redirect_status` can only make it admit a failure early, never claim a
 * payment: the server's status decides.
 */
export function confirmationView(
  status: OrderStatus | undefined,
  cancelReason: CancelReason | null | undefined,
  email: string | undefined,
  stripeSaysFailed: boolean,
  /** For "pay again": the order stays PENDING after a failed payment. */
  orderNumber?: string,
  lang: Locale = "en",
): ConfirmationView {
  const t = getT(lang);
  if (stripeSaysFailed && (status === undefined || status === "PENDING")) {
    return {
      kind: "problem",
      title: t("confirm.failed.title"),
      text: t("confirm.failed.text"),
      // The same order, its own PaymentIntent: never a second order for the same cart.
      action: orderNumber
        ? { href: routes.checkoutPay(orderNumber), label: t("confirm.retry") }
        : { href: routes.checkout(), label: t("confirm.tryAgain") },
    };
  }
  if (status === undefined || status === "PENDING") {
    return {
      kind: "processing",
      title: t("confirm.processing.title"),
      text: t("confirm.processing.text"),
    };
  }
  if (status === "AUTHORIZED") {
    return {
      kind: "processing",
      title: t("confirm.authorized.title"),
      text: t("confirm.authorized.text"),
    };
  }
  if (PAID.includes(status)) {
    return {
      kind: "paid",
      title: t("confirm.paid.title"),
      text: email ? t("confirm.paid.sentTo", { email }) : t("confirm.paid.sent"),
    };
  }
  if (status === "CANCELLED" && cancelReason === "OUT_OF_STOCK") {
    return {
      kind: "problem",
      title: t("confirm.soldOut.title"),
      text: t("confirm.soldOut.text"),
      action: { href: routes.cart(), label: t("confirm.backToCart") },
    };
  }
  if (status === "CANCELLED" && cancelReason === "PAYMENT_FAILED") {
    return {
      kind: "problem",
      title: t("confirm.failed.title"),
      text: t("confirm.paymentFailed.text"),
      action: { href: routes.checkout(), label: t("confirm.tryAgain") },
    };
  }
  if (status === "EXPIRED") {
    return {
      kind: "problem",
      title: t("confirm.expired.title"),
      text: t("confirm.expired.text"),
      action: { href: routes.cart(), label: t("confirm.backToCart") },
    };
  }
  return {
    kind: "problem",
    title: t("confirm.cancelled.title"),
    text: t("confirm.cancelled.text"),
    action: { href: routes.books(), label: t("confirm.keepBrowsing") },
  };
}
