"use client";

import {
  type Address,
  amountDue,
  type CartItem,
  deliveryEstimate,
  type OrderTotals,
  SHIPPING_COUNTRIES,
  type ShippingMethod,
} from "@shelfwise/shared";
import type { ReactNode } from "react";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate";
import { formatCents } from "@/components/shop/PriceTag";
import { useLang, useT } from "@/i18n/client";
import { useCurrentMinute } from "@/lib/use-current-minute";

import { OrderItems, OrderTotalsList } from "./OrderSummary";

interface ReviewReceiptProps {
  items: CartItem[];
  totals: OrderTotals;
  method: ShippingMethod;
  promoCode?: string;
  email?: string;
  /** The home address, or the pickup point's address. */
  deliverTo?: Partial<Address>;
  /** "Packstation" / "Postfiliale" when it's picked up there; home delivery otherwise. */
  pickupPoint?: string;
  deliveryNote?: string;
  /** Null: billed to the shipping address. */
  billingAddress?: Partial<Address> | null;
  /** For tests; the browser's current minute otherwise. */
  now?: number;
}

/**
 * ★ The review step as a receipt (CHECKLIST §4.6): the books, the total with the VAT it
 * contains, when it should arrive, where it goes, who's billed, how it's paid, and where
 * the confirmation goes, all on one card right before "Buy now". The numbers are the
 * sidebar's (`OrderTotalsList`); the server recomputes them when the order is created.
 */
export function ReviewReceipt({
  items,
  totals,
  method,
  promoCode,
  email,
  deliverTo,
  pickupPoint,
  deliveryNote,
  billingAddress,
  now,
}: ReviewReceiptProps) {
  const t = useT();
  const lang = useLang();
  const minute = useCurrentMinute();
  const at = now ?? minute;
  // Only books in stock reach checkout, so the book page's estimate applies.
  const estimate = at === null ? null : deliveryEstimate(new Date(at), method);
  const due = amountDue(totals);

  return (
    <section
      aria-labelledby="receipt-heading"
      className="grid gap-4 rounded-md border border-line bg-surface p-5 shadow-sm"
    >
      <h3 id="receipt-heading" className="font-serif text-lg text-ink">
        {t("orderSummary.label")}
      </h3>
      <OrderItems items={items} />
      <OrderTotalsList
        totals={totals}
        method={method}
        promoCode={promoCode}
        className="border-t border-dashed border-line-strong pt-4"
      />
      <dl className="grid gap-3 border-t border-dashed border-line-strong pt-4 text-sm">
        <ReviewRow term={t("review.arrives")}>
          {estimate ? (
            <>
              <strong className="font-semibold">
                {formatDayRange(estimate.earliest, estimate.latest, lang)}
              </strong>
              <span className="text-ink-muted"> · {t(`method.${method}`)}</span>
            </>
          ) : (
            t(`method.${method}`)
          )}
        </ReviewRow>
        <ReviewRow
          term={pickupPoint ? t("form.pickUpAt", { point: pickupPoint }) : t("form.deliverTo")}
        >
          {deliverTo && <AddressLine address={deliverTo} />}
        </ReviewRow>
        {deliveryNote && <ReviewRow term={t("form.noteForDriverTerm")}>{deliveryNote}</ReviewRow>}
        <ReviewRow term={t("form.billingAddress")}>
          {billingAddress ? <AddressLine address={billingAddress} /> : t("form.same")}
        </ReviewRow>
        <ReviewRow term={t("step.payment")}>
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
        </ReviewRow>
        <ReviewRow term={t("review.confirmationTo")}>{email}</ReviewRow>
      </dl>
    </section>
  );
}

function ReviewRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[10rem_1fr]">
      <dt className="text-ink-muted">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

/** One address as a line, for a finished step's summary and the receipt. */
export function AddressLine({ address }: { address: Partial<Address> }) {
  const t = useT();
  const country = SHIPPING_COUNTRIES.some((c) => c.code === address.country)
    ? t(`country.${address.country!}`)
    : address.country;
  return (
    <address className="inline not-italic">
      {address.fullName}, {address.line1}
      {address.line2 ? `, ${address.line2}` : ""}, {address.postalCode} {address.city}, {country}
    </address>
  );
}
