import {
  SHIPPING,
  SHIPPING_COUNTRIES,
  shippingCentsFor,
  type ShippingMethod,
} from "@shelfwise/shared";

import { RETURN_POSTAGE, WITHDRAWAL_DAYS } from "@/content/withdrawal";
import { type Locale, localizeHref } from "@/i18n/config";
import { SITE_URL } from "@/lib/env";

/** Absolute URL of a page in `lang` ("/search" → "https://…/de/search"). */
export const at = (path: string, lang: Locale) => `${SITE_URL}${localizeHref(path, lang)}`;

/**
 * Read from the same constants as checkout, so structured data can't disagree with it.
 */
export function merchantReturnPolicy() {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: SHIPPING_COUNTRIES.map((c) => c.code),
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: WITHDRAWAL_DAYS,
    returnMethod: "https://schema.org/ReturnByMail",
    returnFees:
      RETURN_POSTAGE === "customer"
        ? "https://schema.org/ReturnShippingFees"
        : "https://schema.org/FreeReturn",
  };
}

const days = (min: number, max: number) => ({
  "@type": "QuantitativeValue",
  minValue: min,
  maxValue: max,
  unitCode: "DAY",
});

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
