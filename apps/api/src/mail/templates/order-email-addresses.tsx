import { Text } from "@react-email/components";
import type { Order } from "@shelfwise/shared";

import { AddressLines, ink, small } from "./parts.js";

export function OrderEmailAddresses({ order }: { order: Order }) {
  const { shippingAddress: address, billingAddress: billing } = order;
  return (
    <>
      <Text style={{ ...small, color: ink, fontWeight: "bold" }}>Shipping to</Text>
      <Text style={{ ...small, marginBottom: "24px" }}>
        <AddressLines address={address} />
      </Text>
      {order.deliveryNote ? (
        <>
          <Text style={{ ...small, color: ink, fontWeight: "bold" }}>Note for the driver</Text>
          <Text style={{ ...small, marginBottom: "24px" }}>{order.deliveryNote}</Text>
        </>
      ) : null}
      {billing ? (
        <>
          <Text style={{ ...small, color: ink, fontWeight: "bold" }}>Billing address</Text>
          <Text style={{ ...small, marginBottom: "24px" }}>
            <AddressLines address={billing} />
          </Text>
        </>
      ) : null}
    </>
  );
}
