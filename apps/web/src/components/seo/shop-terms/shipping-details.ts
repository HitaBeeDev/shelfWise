import {
  SHIPPING,
  SHIPPING_COUNTRIES,
  shippingCentsFor,
  type ShippingMethod,
} from "@shelfwise/shared";

import { days } from "./days";

/**
 * From `SHIPPING`, the checkout's own rule.
 */
export function shippingDetails(priceCents: number) {
  const methods = Object.keys(SHIPPING) as ShippingMethod[];
  return SHIPPING_COUNTRIES.flatMap((country) =>
    methods.map((method) => ({
      "@type": "OfferShippingDetails",
      shippingLabel: method === "STANDARD" ? "Standard" : "Express",
      shippingRate: {
        "@type": "MonetaryAmount",
        value: (shippingCentsFor(priceCents, method) / 100).toFixed(2),
        currency: "EUR",
      },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: country.code },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        handlingTime: days(0, 1),
        transitTime: days(SHIPPING[method].workingDays.min, SHIPPING[method].workingDays.max),
      },
    })),
  );
}
