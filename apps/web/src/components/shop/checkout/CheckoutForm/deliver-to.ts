import { pickupPointAddress } from "@shelfwise/shared";

import type { Values } from "./CheckoutForm.types";

/** Where the parcel goes: the pickup point's address, or the shipping address. */
export function deliverTo(values: Partial<Values>) {
  const address = values.shippingAddress;
  const point = values.deliveryPoint;
  if (!address) return address;
  if (!point?.number || !point.type) return address;
  return pickupPointAddress(
    { type: point.type, number: point.number },
    {
      fullName: address.fullName ?? "",
      postalCode: address.postalCode ?? "",
      city: address.city ?? "",
    },
  );
}
