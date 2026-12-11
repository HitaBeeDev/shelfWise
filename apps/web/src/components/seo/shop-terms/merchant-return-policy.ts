import { SHIPPING_COUNTRIES } from "@shelfwise/shared";

import { RETURN_POSTAGE, WITHDRAWAL_DAYS } from "@/content/withdrawal/withdrawal.constants";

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
