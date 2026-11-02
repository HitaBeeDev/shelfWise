"use client";

import {
  type CheckoutInput,
  checkoutInputSchema,
  SHIPPING_COUNTRIES,
  type ShippingMethod,
} from "@shelfwise/shared";
import { type ReactNode, useEffect, useState } from "react";
import { type FieldPath, FormProvider, useWatch } from "react-hook-form";

import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { useUser } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { applyServerErrors, collectPaths, useZodForm } from "@/lib/forms";

import { CheckoutStep } from "./CheckoutStep";
import { PaymentNotice } from "./PaymentNotice";
import { ShippingMethodField } from "./ShippingMethodField";

type Values = CheckoutInput;

const STEPS: { title: string; fields: FieldPath<Values>[] }[] = [
  { title: "Email", fields: ["email"] },
  {
    title: "Shipping address",
    fields: [
      "shippingAddress.fullName",
      "shippingAddress.line1",
      "shippingAddress.line2",
      "shippingAddress.postalCode",
      "shippingAddress.city",
      "shippingAddress.country",
    ],
  },
  { title: "Shipping method", fields: ["shippingMethod"] },
];
const PAYMENT_STEP = STEPS.length;

const METHOD_LABEL: Record<ShippingMethod, string> = {
  STANDARD: "Standard shipping",
  EXPRESS: "Express shipping",
};

interface CheckoutFormProps {
  subtotalCents: number;
  /** The summary beside the form shows the chosen method's shipping in the total. */
  onMethodChange: (method: ShippingMethod) => void;
  /**
   * Called with the validated details once all three steps are done. Creates the order;
   * if it throws (e.g. a book sold out meanwhile), the API error is shown on the form.
   */
  onComplete: (values: Values) => Promise<void>;
  /** An earlier step is being edited: any order created from the old details is void. */
  onEditDetails: () => void;
  /** The payment step's content, once an order exists. */
  payment: ReactNode;
}

/**
 * ★ Checkout in steps: email → address → shipping method. One React Hook Form instance
 * validated by the shared `checkoutInputSchema` (the API validates the same schema);
 * "Continue" validates only the current step's fields.
 */
export function CheckoutForm({
  subtotalCents,
  onMethodChange,
  onComplete,
  onEditDetails,
  payment,
}: CheckoutFormProps) {
  const { user } = useUser();
  const [step, setStep] = useState(0);
  const [creating, setCreating] = useState(false);
  const form = useZodForm(checkoutInputSchema, {
    defaultValues: {
      email: "",
      shippingAddress: {
        fullName: "",
        line1: "",
        line2: "",
        postalCode: "",
        city: "",
        country: "DE",
      },
      shippingMethod: "STANDARD",
    },
  });
  const values = useWatch({ control: form.control }) as Partial<Values>;

  const method = values.shippingMethod;
  useEffect(() => {
    if (method) onMethodChange(method);
  }, [method, onMethodChange]);

  // Signed-in readers don't type their email or name again.
  useEffect(() => {
    if (!user) return;
    if (!form.getValues("email")) form.setValue("email", user.email);
    if (!form.getValues("shippingAddress.fullName")) {
      form.setValue("shippingAddress.fullName", user.name);
    }
  }, [user, form]);

  const next = async () => {
    const current = STEPS[step];
    if (current && (await form.trigger(current.fields, { shouldFocus: true }))) {
      setStep((s) => s + 1);
    }
  };

  /** Validate everything; if an earlier (collapsed) step is wrong, reopen that step. */
  const finish = async () => {
    if (!(await form.trigger())) {
      const broken = STEPS.findIndex((s) => s.fields.some((f) => form.getFieldState(f).invalid));
      if (broken >= 0) setStep(broken);
      return;
    }
    await form.handleSubmit(async (parsed) => {
      form.clearErrors("root");
      setCreating(true);
      try {
        await onComplete(parsed);
        setStep(PAYMENT_STEP);
      } catch (error) {
        // Field errors go back onto their fields (and that step reopens); anything else
        // shows above the button.
        applyServerErrors(error, form.setError, collectPaths(form.getValues()));
        const broken = STEPS.findIndex((s) => s.fields.some((f) => form.getFieldState(f).invalid));
        if (broken >= 0) setStep(broken);
      } finally {
        setCreating(false);
      }
    })();
  };

  const edit = (i: number) => {
    onEditDetails();
    setStep(i);
  };

  const state = (i: number): "done" | "current" | "upcoming" =>
    i < step ? "done" : i === step ? "current" : "upcoming";
  const address = values.shippingAddress;
  const country = SHIPPING_COUNTRIES.find((c) => c.code === address?.country)?.name;

  return (
    <FormProvider {...form}>
      <form
        noValidate
        aria-label="Checkout"
        className="grid gap-4"
        // Enter means "Continue" for the current step, never "submit everything".
        onSubmit={(event) => {
          event.preventDefault();
          void (step < STEPS.length - 1 ? next() : finish());
        }}
      >
        <CheckoutStep
          number={1}
          title="Email"
          state={state(0)}
          summary={values.email}
          onEdit={() => edit(0)}
        >
          <FormField
            name="email"
            label="Email"
            hint="For your order confirmation and shipping updates."
            required
          >
            {(field) => <Input type="email" autoComplete="email" {...field} />}
          </FormField>
          <Button type="submit" className="justify-self-start">
            Continue
          </Button>
        </CheckoutStep>

        <CheckoutStep
          number={2}
          title="Shipping address"
          state={state(1)}
          summary={
            address && (
              <address className="not-italic">
                {address.fullName}, {address.line1}
                {address.line2 ? `, ${address.line2}` : ""}, {address.postalCode} {address.city},{" "}
                {country}
              </address>
            )
          }
          onEdit={() => edit(1)}
        >
          <FormField name="shippingAddress.fullName" label="Full name" required>
            {(field) => <Input autoComplete="shipping name" {...field} />}
          </FormField>
          <FormField name="shippingAddress.line1" label="Street and house number" required>
            {(field) => <Input autoComplete="shipping address-line1" {...field} />}
          </FormField>
          <FormField
            name="shippingAddress.line2"
            label="Address line 2"
            hint="Apartment, c/o, company (optional)."
          >
            {(field) => <Input autoComplete="shipping address-line2" {...field} />}
          </FormField>
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <FormField name="shippingAddress.postalCode" label="Postal code" required>
              {(field) => (
                <Input autoComplete="shipping postal-code" inputMode="numeric" {...field} />
              )}
            </FormField>
            <FormField name="shippingAddress.city" label="City" required>
              {(field) => <Input autoComplete="shipping address-level2" {...field} />}
            </FormField>
          </div>
          <FormField name="shippingAddress.country" label="Country" required>
            {(field) => (
              <Select autoComplete="shipping country" {...field}>
                {SHIPPING_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <Button type="submit" className="justify-self-start">
            Continue
          </Button>
        </CheckoutStep>

        <CheckoutStep
          number={3}
          title="Shipping method"
          state={state(2)}
          summary={values.shippingMethod && METHOD_LABEL[values.shippingMethod]}
          onEdit={() => edit(2)}
        >
          <ShippingMethodField subtotalCents={subtotalCents} />
          <FormRootError />
          <Button type="submit" loading={creating} className="justify-self-start">
            {creating ? "Preparing payment…" : "Continue to payment"}
          </Button>
        </CheckoutStep>

        <CheckoutStep
          number={4}
          title="Payment"
          state={step >= PAYMENT_STEP ? "current" : "upcoming"}
        >
          <PaymentNotice />
          {payment}
        </CheckoutStep>
      </form>
    </FormProvider>
  );
}
