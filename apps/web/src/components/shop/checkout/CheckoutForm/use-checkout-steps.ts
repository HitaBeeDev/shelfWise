"use client";

import { useState } from "react";

import { useUser } from "@/components/providers/auth/use-user";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import { collectPaths } from "@/lib/forms/collect-paths";

import { PAYMENT_STEP } from "./checkout-form.constants";
import type { CheckoutFormApi, CheckoutFormProps, Values } from "./CheckoutForm.types";
import type { stepsFor } from "./steps-for";

interface CheckoutStepsInput {
  form: CheckoutFormApi;
  steps: ReturnType<typeof stepsFor>;
  onComplete: CheckoutFormProps["onComplete"];
  onEditDetails: CheckoutFormProps["onEditDetails"];
  saveAddresses: (parsed: Values) => void;
}

export function useCheckoutSteps(input: CheckoutStepsInput) {
  const { form, steps, onComplete, onEditDetails, saveAddresses } = input;
  const { user } = useUser();
  const [step, setStep] = useState(0);
  const [creating, setCreating] = useState(false);
  const reopenBrokenStep = () => {
    const broken = steps.findIndex((s) => s.fields.some((f) => form.getFieldState(f).invalid));
    if (broken >= 0) setStep(broken);
  };

  const next = async () => {
    const current = steps[step];
    if (current && (await form.trigger(current.fields, { shouldFocus: true }))) {
      setStep((s) => s + 1);
    }
  };

  /** Validate everything; if an earlier (collapsed) step is wrong, reopen that step. */
  const finish = async () => {
    if (!(await form.trigger())) return reopenBrokenStep();
    await form.handleSubmit(async (parsed) => {
      form.clearErrors("root");
      setCreating(true);
      try {
        await onComplete(parsed);
        if (user) saveAddresses(parsed);
        setStep(PAYMENT_STEP);
      } catch (error) {
        // Field errors go back onto their fields (and that step reopens); anything else
        // shows above the button.
        applyServerErrors(error, form.setError, collectPaths(form.getValues()));
        reopenBrokenStep();
      } finally {
        setCreating(false);
      }
    })();
  };

  return {
    step,
    creating,
    edit: (i: number) => {
      onEditDetails();
      setStep(i);
    },
    // Enter means "Continue" for the current step, never "submit everything".
    advance: () => {
      if (step >= PAYMENT_STEP) return;
      void (step < steps.length - 1 ? next() : finish());
    },
  };
}
