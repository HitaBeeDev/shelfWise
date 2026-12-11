"use client";

import { Checkbox } from "@/components/ui/Checkbox";
import { useT } from "@/i18n/client/use-t";

import { EMPTY_ADDRESS } from "./checkout-form.constants";
import type { CheckoutFormApi } from "./CheckoutForm.types";

/** Off by default; on, the billing address starts empty in the shipping country. */
export function SeparateBillingToggle({ form, on }: { form: CheckoutFormApi; on: boolean }) {
  const t = useT();
  return (
    <Checkbox
      checked={on}
      onChange={(e) => {
        const checked = e.currentTarget.checked;
        form.setValue(
          "billingAddress",
          checked ? { ...EMPTY_ADDRESS, country: form.getValues("shippingAddress.country") } : null,
        );
        if (!checked) form.clearErrors("billingAddress");
      }}
      label={t("form.separateBilling")}
      description={t("form.separateBillingHint")}
    />
  );
}
