"use client";

import { checkoutInputSchema } from "@shelfwise/shared";
import { useEffect } from "react";
import { FormProvider, useWatch } from "react-hook-form";

import { SQUARE_FIELDS } from "@/components/account/settings/fields";
import { useSavedAddresses } from "@/components/account/use-saved-addresses";
import { useT } from "@/i18n/client/use-t";
import { useZodForm } from "@/lib/forms/use-zod-form";
import { cn } from "@/lib/utils";

import { CheckoutProgress } from "../CheckoutProgress";
import { StepStage } from "../StepStage/StepStage";
import { CHECKOUT_DEFAULTS, NAV_TITLES, PAYMENT_STEP } from "./checkout-form.constants";
import type { CheckoutFormProps, DeliveryMode, Values } from "./CheckoutForm.types";
import { CheckoutStep } from "./CheckoutStep";
import { stepsFor } from "./steps-for";
import { useAddressSaving } from "./use-address-saving";
import { useCheckoutPrefill } from "./use-checkout-prefill";
import { useCheckoutSteps } from "./use-checkout-steps";

/**
 * One form validated by the shared `checkoutInputSchema`, as the API does; "Continue"
 * validates only the current step's fields.
 */
export function CheckoutForm(props: CheckoutFormProps) {
  const { onMethodChange } = props;
  const t = useT();
  const form = useZodForm(checkoutInputSchema, { defaultValues: CHECKOUT_DEFAULTS });
  const values = useWatch({ control: form.control }) as Partial<Values>;
  const book = useSavedAddresses();
  const saving = useAddressSaving(book);
  const separateBilling = values.billingAddress != null;
  const mode: DeliveryMode = values.deliveryPoint?.type ?? "HOME";
  const steps = stepsFor(separateBilling, mode);
  const { step, creating, edit, advance } = useCheckoutSteps({
    form,
    steps,
    onComplete: props.onComplete,
    onEditDetails: props.onEditDetails,
    saveAddresses: saving.saveAddresses,
  });
  useCheckoutPrefill(form, book.addresses);

  const method = values.shippingMethod;
  useEffect(() => {
    if (method) onMethodChange(method);
  }, [method, onMethodChange]);

  const navTitles = NAV_TITLES.map((k) => t(k));
  const shownStep = Math.min(step, PAYMENT_STEP);

  return (
    <FormProvider {...form}>
      <form
        noValidate
        aria-label={t("form.label")}
        className="grid gap-8"
        onSubmit={(event) => {
          event.preventDefault();
          advance();
        }}
      >
        <CheckoutProgress current={shownStep} titles={navTitles} onSelect={edit} />
        <div className={cn("max-w-2xl", SQUARE_FIELDS)}>
          <StepStage step={shownStep}>
            {(shown) => (
              <CheckoutStep
                shown={shown}
                nextTitle={navTitles[shown + 1] ?? ""}
                form={form}
                values={values}
                mode={mode}
                separateBilling={separateBilling}
                addresses={book.addresses}
                saving={saving}
                creating={creating}
                onEdit={edit}
                order={props}
              />
            )}
          </StepStage>
        </div>
      </form>
    </FormProvider>
  );
}
