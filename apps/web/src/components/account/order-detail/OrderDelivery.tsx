"use client";

import { DELIVERY_POINT_LABEL, type Order, SHIPPING_COUNTRIES } from "@shelfwise/shared";

import { AddressBlock } from "@/components/shop/AddressBlock";
import { useT } from "@/i18n/client/use-t";

/** Where it goes, the delivery note, and the billing address when it differs. */
export function OrderDelivery({ order }: { order: Order }) {
  const t = useT();
  const address = order.shippingAddress;
  const country = SHIPPING_COUNTRIES.some((c) => c.code === address.country)
    ? t(`country.${address.country}`)
    : address.country;
  return (
    <>
      <section aria-labelledby="address-heading" className="grid gap-2">
        <h2 id="address-heading" className="font-serif text-xl">
          {order.deliveryPoint
            ? t("orderDetail.pickUp", { point: DELIVERY_POINT_LABEL[order.deliveryPoint.type] })
            : t("orderDetail.shippingTo")}
        </h2>
        <address className="text-sm text-ink not-italic">
          {address.fullName}
          <br />
          {address.line1}
          {address.line2 && (
            <>
              <br />
              {address.line2}
            </>
          )}
          <br />
          {address.postalCode} {address.city}
          <br />
          {country}
        </address>
      </section>
      {order.deliveryNote && (
        <section aria-labelledby="note-heading" className="grid gap-2">
          <h2 id="note-heading" className="font-serif text-xl">
            {t("orderDetail.note")}
          </h2>
          <p className="text-sm text-pretty text-ink">{order.deliveryNote}</p>
        </section>
      )}
      {order.billingAddress && (
        <section aria-labelledby="billing-heading" className="grid gap-2">
          <h2 id="billing-heading" className="font-serif text-xl">
            {t("orderDetail.billing")}
          </h2>
          <AddressBlock address={order.billingAddress} className="text-sm text-ink" />
        </section>
      )}
    </>
  );
}
