"use client";

import type { Address, CartItem, OrderTotals, ShippingMethod } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { OrderItems } from "../OrderSummary/OrderItems";
import { OrderTotalsList } from "../OrderSummary/OrderTotalsList";
import { AddressLine } from "./AddressLine";
import { ArrivalSummary } from "./ArrivalSummary";
import { PaymentSummary } from "./PaymentSummary";
import { ReviewRow } from "./ReviewRow";

export interface ReviewReceiptProps {
  items: CartItem[];
  totals: OrderTotals;
  method: ShippingMethod;
  promoCode?: string;
  email?: string;
  deliverTo?: Partial<Address>;
  /** "Packstation" / "Postfiliale" when it's picked up there; home delivery otherwise. */
  pickupPoint?: string;
  deliveryNote?: string;
  /** Null: billed to the shipping address. */
  billingAddress?: Partial<Address> | null;
  /** For tests; the browser's current minute otherwise. */
  now?: number;
  onEdit?: (step: number) => void;
}

/**
 * The numbers are the sidebar's; the server recomputes them when the order is created.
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
          <ArrivalSummary method={method} now={now} />
        </ReviewRow>
        <ReviewRow term={t("step.payment")}>
          <PaymentSummary totals={totals} />
        </ReviewRow>
      </dl>
      <div className="grid gap-4">
        <OrderItems items={items} />
        <OrderTotalsList totals={totals} method={method} promoCode={promoCode} />
      </div>
    </section>
  );
}
