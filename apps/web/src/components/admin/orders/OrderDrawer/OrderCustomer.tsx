import { DELIVERY_POINT_LABEL, type Order, SHIPPING_COUNTRIES } from "@shelfwise/shared";

import { AddressBlock } from "@/components/shop/AddressBlock";

const METHOD = { STANDARD: "Standard shipping", EXPRESS: "Express shipping" } as const;

export function OrderCustomer({ order }: { order: Order }) {
  const address = order.shippingAddress;
  const country =
    SHIPPING_COUNTRIES.find((c) => c.code === address.country)?.name ?? address.country;
  return (
    <section aria-label="Customer" className="grid gap-1">
      <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Customer</h3>
      <a href={`mailto:${order.email}`} className="text-accent underline-offset-4 hover:underline">
        {order.email}
      </a>
      <address className="not-italic">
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
        {address.postalCode} {address.city}, {country}
      </address>
      {order.deliveryPoint && (
        <p className="text-ink-muted">
          DHL {DELIVERY_POINT_LABEL[order.deliveryPoint.type]} {order.deliveryPoint.number}
        </p>
      )}
      {order.deliveryNote && (
        <p>
          <span className="text-ink-muted">Note for the driver: </span>
          {order.deliveryNote}
        </p>
      )}
      {order.billingAddress && (
        <div className="grid gap-0.5">
          <p className="text-xs text-ink-muted">Billing address</p>
          <AddressBlock address={order.billingAddress} />
        </div>
      )}
      <p className="text-ink-muted">
        {METHOD[order.shippingMethod]}
        {order.trackingNumber && (
          <>
            {" · "}Tracking <span className="font-mono text-ink">{order.trackingNumber}</span>
          </>
        )}
      </p>
    </section>
  );
}
