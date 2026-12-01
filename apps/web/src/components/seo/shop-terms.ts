import {
  SHIPPING,
  SHIPPING_COUNTRIES,
  shippingCentsFor,
  type ShippingMethod,
} from "@shelfwise/shared";

import { RETURN_POSTAGE, WITHDRAWAL_DAYS } from "@/content/withdrawal";
import { type Locale, localizeHref } from "@/i18n/config";
import { SITE_URL } from "@/lib/env";
import { routes } from "@/lib/routes";

/** Absolute URL of a page in `lang` ("/search" → "https://…/de/search"). */
export const at = (path: string, lang: Locale) => `${SITE_URL}${localizeHref(path, lang)}`;

/**
 * ★ The shop's return terms as schema.org `MerchantReturnPolicy`: the statutory withdrawal
 * period, returned by post, postage as `RETURN_POSTAGE` says. One source for the shop
 * (home) and every book's offer, read from the same constants as the withdrawal page.
 */
export function merchantReturnPolicy(lang: Locale) {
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
    merchantReturnLink: at(routes.withdrawal(), lang),
  };
}

const days = (min: number, max: number) => ({
  "@type": "QuantitativeValue",
  minValue: min,
  maxValue: max,
  unitCode: "DAY",
});

/**
 * ★ What sending one book costs and how long it takes, per country we ship to, as
 * schema.org `OfferShippingDetails`, from `SHIPPING` (the checkout's rule: free standard
 * shipping from the threshold on). Handling: out the same working day before the cutoff,
 * else the next. Both methods, so express shows too.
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
