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

import { textAction } from "./checkout-styles";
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
  /** Back to the step a row came from (0 contact, 1 address, 2 delivery). */
  onEdit?: (step: number) => void;
}

/**
 * ★ The review step as a receipt (CHECKLIST §4.6): the books, the total with the VAT it
 * contains, when it should arrive (simulated), where it goes, who's billed, how it's paid,
 * and where the confirmation goes, as rows on thin rules right before "Buy now", each
 * with "Edit" back to its step. The numbers are the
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
  onEdit,
}: ReviewReceiptProps) {
  const t = useT();
  const lang = useLang();
  const minute = useCurrentMinute();
  const at = now ?? minute;
  // Only books in stock reach checkout, so the book page's estimate applies.
  const estimate = at === null ? null : deliveryEstimate(new Date(at), method);
  const due = amountDue(totals);

  return (
    <section aria-labelledby="receipt-heading" className="grid gap-5">
      <h3 id="receipt-heading" className="sr-only">
        {t("orderSummary.label")}
      </h3>
      <dl className="grid border-t border-ink text-sm">
        <ReviewRow term={t("review.confirmationTo")} onEdit={onEdit && (() => onEdit(0))}>
          {email}
        </ReviewRow>
        <ReviewRow
          term={pickupPoint ? t("form.pickUpAt", { point: pickupPoint }) : t("form.deliverTo")}
          onEdit={onEdit && (() => onEdit(1))}
        >
          {deliverTo && <AddressLine address={deliverTo} />}
          {deliveryNote && (
            <span className="block text-ink-muted">
              {t("form.noteForDriver", { note: deliveryNote })}
            </span>
          )}
        </ReviewRow>
        <ReviewRow term={t("form.billingAddress")} onEdit={onEdit && (() => onEdit(1))}>
          {billingAddress ? <AddressLine address={billingAddress} /> : t("form.same")}
        </ReviewRow>
        <ReviewRow term={t("review.arrives")} onEdit={onEdit && (() => onEdit(2))}>
          {estimate ? (
            <>
              {formatDayRange(estimate.earliest, estimate.latest, lang)}
              <span className="text-ink-muted">
                {" "}
                · {t(`method.${method}`)} · {t("review.simulated")}
              </span>
            </>
          ) : (
            t(`method.${method}`)
          )}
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
      </dl>
      <div className="grid gap-4">
        <OrderItems items={items} />
        <OrderTotalsList totals={totals} method={method} promoCode={promoCode} />
      </div>
    </section>
  );
}

function ReviewRow({
  term,
  children,
  onEdit,
}: {
  term: string;
  children: ReactNode;
  onEdit?: () => void;
}) {
  const t = useT();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 border-b border-line py-3 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
      <dt className="text-ink-muted">{term}</dt>
      <dd className="col-span-2 row-start-2 text-ink sm:col-span-1 sm:row-start-auto">
        {children}
      </dd>
      {onEdit && (
        <dd className="col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto">
          <button type="button" onClick={onEdit} className={textAction}>
            {t("step.edit")}
            <span className="sr-only"> {term}</span>
          </button>
        </dd>
      )}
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
