"use client";

import {
  type Address,
  type CartItem,
  type CheckoutInput,
  checkoutInputSchema,
  DELIVERY_NOTE_MAX,
  DELIVERY_POINT_LABEL,
  type DeliveryPointType,
  type OrderTotals,
  type PaymentProvider,
  pickupPointAddress,
  type ShippingMethod,
} from "@shelfwise/shared";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type FieldPath, FormProvider, useWatch } from "react-hook-form";

import { SQUARE_FIELDS } from "@/components/account/settings/fields";
import { useSavedAddresses } from "@/components/account/use-saved-addresses";
import { AddressFields } from "@/components/form/AddressFields";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { useUser } from "@/components/providers/AuthProvider";
import { Arrow } from "@/components/shop/home/Arrow";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { withdrawalSummary } from "@/content/withdrawal";
import { useLang, useLocalizeMessage, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { applyServerErrors, collectPaths, useZodForm } from "@/lib/forms";
import { cn } from "@/lib/utils";

import { actionArrow, choiceRow, stepAction } from "./checkout-styles";
import { CheckoutProgress } from "./CheckoutProgress";
import { PaymentNotice } from "./PaymentNotice";
import { PickupPointFields } from "./PickupPointFields";
import { ReviewReceipt } from "./ReviewReceipt";
import { fillAddress, SaveAddressOption, SavedAddressChoice } from "./SavedAddressPicker";
import { ShippingMethodField } from "./ShippingMethodField";
import { StepHeading, StepStage } from "./StepStage";

type Values = CheckoutInput;

type AddressKey = "shippingAddress" | "billingAddress";
const ADDRESS_FIELDS = ["fullName", "line1", "line2", "postalCode", "city", "country"] as const;
const addressPaths = (key: AddressKey) =>
  ADDRESS_FIELDS.map((f) => `${key}.${f}`) as FieldPath<Values>[];
const EMPTY_ADDRESS: Address = {
  fullName: "",
  line1: "",
  line2: "",
  postalCode: "",
  city: "",
  country: "DE",
};

type DeliveryMode = "HOME" | DeliveryPointType;

/**
 * The steps; the address step checks what's shown: the home address and its note, or a
 * pickup point (CHECKLIST 25.7), plus the billing address when separate. The review step
 * (withdrawal information, "Buy now") creates the order; payment comes after it.
 */
const stepsFor = (
  separateBilling: boolean,
  mode: DeliveryMode,
): { title: MessageKey; fields: FieldPath<Values>[] }[] => [
  { title: "step.email", fields: ["email"] },
  {
    title: "step.addresses",
    fields: [
      ...(mode === "HOME"
        ? [...addressPaths("shippingAddress"), "deliveryNote" as const]
        : ([
            "shippingAddress.fullName",
            "shippingAddress.postalCode",
            "shippingAddress.city",
            "deliveryPoint.postNumber",
            "deliveryPoint.number",
          ] as FieldPath<Values>[])),
      ...(separateBilling ? addressPaths("billingAddress") : []),
    ],
  },
  { title: "step.shippingMethod", fields: ["shippingMethod"] },
  { title: "step.review", fields: [] },
];
const PAYMENT_STEP = stepsFor(false, "HOME").length;
const DELIVERY_MODES: DeliveryMode[] = ["HOME", "PACKSTATION", "POSTFILIALE"];

/** The navigator's names for the five steps, payment included. */
const NAV_TITLES: MessageKey[] = [
  "step.nav.contact",
  "step.nav.address",
  "step.nav.delivery",
  "step.nav.review",
  "step.nav.payment",
];

interface CheckoutFormProps {
  subtotalCents: number;
  /** The books, for the review step's receipt. */
  items: CartItem[];
  /** The totals the sidebar shows (with any promo code or gift cards), for the receipt. */
  totals: OrderTotals;
  promoCode?: string;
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
  /** Who takes the payment, for the notice above it (CHECKLIST 25.8). */
  paymentProvider?: PaymentProvider;
}

/**
 * ★ Checkout in steps: email → address (home or a DHL pickup point) → shipping method →
 * review and order (withdrawal terms, "Buy now") → payment. One React Hook Form instance
 * validated by the shared `checkoutInputSchema` (the API validates the same schema);
 * "Continue" validates only the current step's fields.
 */
export function CheckoutForm({
  subtotalCents,
  items,
  totals,
  promoCode,
  onMethodChange,
  onComplete,
  onEditDetails,
  payment,
  paymentProvider,
}: CheckoutFormProps) {
  const { user } = useUser();
  const t = useT();
  const lang = useLang();
  const localize = useLocalizeMessage();
  const [step, setStep] = useState(0);
  const [creating, setCreating] = useState(false);
  const form = useZodForm(checkoutInputSchema, {
    defaultValues: {
      email: "",
      shippingAddress: EMPTY_ADDRESS,
      // Null: bill to the shipping address (the usual case).
      billingAddress: null,
      shippingMethod: "STANDARD",
      // Home delivery; a Packstation or Postfiliale sets this (CHECKLIST 25.7).
      deliveryPoint: null,
      deliveryNote: "",
    },
  });
  const values = useWatch({ control: form.control }) as Partial<Values>;
  // ★ Saved addresses (CHECKLIST 25.7): signed-in readers pick one; new ones can be saved.
  const book = useSavedAddresses();
  const saved = book.addresses;
  const toast = useToast();
  const [save, setSave] = useState({ shippingAddress: false, billingAddress: false });
  const prefilled = useRef(false);
  const separateBilling = values.billingAddress != null;
  const mode: DeliveryMode = values.deliveryPoint?.type ?? "HOME";
  const STEPS = stepsFor(separateBilling, mode);

  /** Switch between home delivery and a pickup point, keeping what still applies. */
  const setMode = (next: DeliveryMode) => {
    if (next === mode) return;
    const line1 = form.getValues("shippingAddress.line1");
    const fromPoint = /^(Packstation|Postfiliale) \d{3}$/.test(line1);
    if (next === "HOME") {
      form.setValue("deliveryPoint", null);
      if (fromPoint) form.setValue("shippingAddress.line1", "");
    } else {
      form.setValue("deliveryPoint", {
        type: next,
        number: "",
        postNumber: form.getValues("deliveryPoint")?.postNumber ?? "",
      });
      form.setValue("shippingAddress.line1", "");
      form.setValue("shippingAddress.line2", "");
      form.setValue("shippingAddress.country", "DE");
      form.setValue("deliveryNote", "");
      // Express doesn't go to lockers.
      if (form.getValues("shippingMethod") === "EXPRESS")
        form.setValue("shippingMethod", "STANDARD");
    }
    form.clearErrors(["shippingAddress", "deliveryPoint", "deliveryNote"]);
  };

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

  // The default saved address fills an empty shipping address once, when it's known.
  useEffect(() => {
    if (prefilled.current || saved.length === 0) return;
    prefilled.current = true;
    const fallback = saved.find((a) => a.isDefault) ?? saved[0];
    if (fallback && !form.getValues("shippingAddress.line1")) {
      fillAddress(form.setValue as never, "shippingAddress", fallback);
    }
  }, [saved, form]);

  /** After the order exists: save the addresses the reader asked to keep. */
  const saveAddresses = (parsed: Values) => {
    const keep = [
      save.shippingAddress && parsed.shippingAddress,
      save.billingAddress && parsed.billingAddress,
    ].filter((a): a is NonNullable<Values["shippingAddress"]> => Boolean(a));
    for (const address of keep) {
      book.add.mutate(address, {
        onError: (error) =>
          toast({
            title: t("form.saveAddressFailed"),
            description: error instanceof Error ? localize(error.message) : undefined,
            variant: "error",
          }),
      });
    }
    setSave({ shippingAddress: false, billingAddress: false });
  };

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
        if (user) saveAddresses(parsed);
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

  const address = values.shippingAddress;
  const point = values.deliveryPoint;
  const deliverTo =
    address &&
    (point?.number && point.type
      ? pickupPointAddress(
          { type: point.type, number: point.number, postNumber: point.postNumber ?? "" },
          {
            fullName: address.fullName ?? "",
            postalCode: address.postalCode ?? "",
            city: address.city ?? "",
          },
        )
      : address);

  const navTitles = NAV_TITLES.map((k) => t(k));
  const continueTo = (i: number) => (
    <button type="submit" className={stepAction()}>
      {t("form.continueTo", { step: navTitles[i + 1] ?? "" })}
      <Arrow className={actionArrow} />
    </button>
  );

  return (
    <FormProvider {...form}>
      <form
        noValidate
        aria-label={t("form.label")}
        className="grid gap-8"
        // Enter means "Continue" for the current step, never "submit everything".
        onSubmit={(event) => {
          event.preventDefault();
          if (step >= PAYMENT_STEP) return;
          void (step < STEPS.length - 1 ? next() : finish());
        }}
      >
        <CheckoutProgress
          current={Math.min(step, PAYMENT_STEP)}
          titles={navTitles}
          onSelect={edit}
        />
        <div className={cn("max-w-2xl", SQUARE_FIELDS)}>
          <StepStage step={Math.min(step, PAYMENT_STEP)}>
            {(shown) => {
              switch (shown) {
                case 0:
                  return (
                    <div className="grid gap-6">
                      <StepHeading
                        title={t("step.contactTitle")}
                        lead={t(user ? "step.contactLeadUser" : "step.contactLead")}
                      />
                      <FormField
                        name="email"
                        label={t("common.email")}
                        hint={t("form.emailHint")}
                        required
                        className="max-w-md"
                      >
                        {(field) => <Input type="email" autoComplete="email" {...field} />}
                      </FormField>
                      {continueTo(0)}
                    </div>
                  );
                case 1:
                  return (
                    <div className="grid gap-6">
                      <StepHeading title={t("step.addressTitle")} lead={t("step.addressLead")} />
                      {/* ★ Where it goes (CHECKLIST 25.7): home, or a DHL pickup point (demo). */}
                      <fieldset className="grid gap-2 sm:grid-cols-3">
                        <legend className="mb-2 text-sm text-ink">{t("form.deliverTo")}</legend>
                        {DELIVERY_MODES.map((m) => (
                          <label key={m} className={choiceRow}>
                            <input
                              type="radio"
                              name="delivery-mode"
                              value={m}
                              checked={mode === m}
                              onChange={() => setMode(m)}
                            />
                            <span className="grid gap-0.5">
                              <span className="text-sm font-medium text-ink">{t(`mode.${m}`)}</span>
                              <span className="text-xs text-ink-muted">{t(`mode.${m}.hint`)}</span>
                            </span>
                          </label>
                        ))}
                      </fieldset>
                      {mode === "HOME" ? (
                        <>
                          <SavedAddressChoice prefix="shippingAddress" addresses={saved}>
                            <AddressFields prefix="shippingAddress" section="shipping" />
                            {user && (
                              <SaveAddressOption
                                prefix="shippingAddress"
                                addresses={saved}
                                checked={save.shippingAddress}
                                onChange={(v) => setSave((s) => ({ ...s, shippingAddress: v }))}
                              />
                            )}
                          </SavedAddressChoice>
                          <FormField
                            name="deliveryNote"
                            label={t("form.deliveryNote")}
                            hint={t("form.deliveryNoteHint", { max: DELIVERY_NOTE_MAX })}
                          >
                            {(field) => (
                              <Textarea rows={2} maxLength={DELIVERY_NOTE_MAX} {...field} />
                            )}
                          </FormField>
                        </>
                      ) : (
                        <PickupPointFields type={mode} />
                      )}
                      {/* ★ A separate billing address (CHECKLIST 25.7): off by default; on, it starts empty in the shipping country. */}
                      <Checkbox
                        checked={separateBilling}
                        onChange={(e) => {
                          const on = e.currentTarget.checked;
                          form.setValue(
                            "billingAddress",
                            on
                              ? {
                                  ...EMPTY_ADDRESS,
                                  country: form.getValues("shippingAddress.country"),
                                }
                              : null,
                          );
                          if (!on) form.clearErrors("billingAddress");
                        }}
                        label={t("form.separateBilling")}
                        description={t("form.separateBillingHint")}
                      />
                      {separateBilling && (
                        <fieldset className="grid gap-4 border-t border-line pt-5">
                          <legend className="float-left mb-1 text-sm font-medium text-ink">
                            {t("form.billingAddress")}
                          </legend>
                          <SavedAddressChoice prefix="billingAddress" addresses={saved}>
                            <AddressFields prefix="billingAddress" section="billing" />
                            {user && (
                              <SaveAddressOption
                                prefix="billingAddress"
                                addresses={saved}
                                checked={save.billingAddress}
                                onChange={(v) => setSave((s) => ({ ...s, billingAddress: v }))}
                              />
                            )}
                          </SavedAddressChoice>
                        </fieldset>
                      )}
                      <p className="text-xs text-ink-muted">{t("step.fictional")}</p>
                      {continueTo(1)}
                    </div>
                  );
                case 2:
                  return (
                    <div className="grid gap-6">
                      <StepHeading title={t("step.deliveryTitle")} lead={t("step.deliveryLead")} />
                      <ShippingMethodField
                        subtotalCents={subtotalCents}
                        expressUnavailable={
                          mode === "HOME"
                            ? undefined
                            : t("form.expressNot", { point: DELIVERY_POINT_LABEL[mode] })
                        }
                      />
                      {continueTo(2)}
                    </div>
                  );
                case 3:
                  return (
                    // ★ Review and order (CHECKLIST 25.7): everything once more, the withdrawal terms, then "Buy now".
                    <div className="grid gap-6">
                      <StepHeading title={t("step.reviewTitle")} lead={t("step.reviewLead")} />
                      <ReviewReceipt
                        items={items}
                        totals={totals}
                        method={values.shippingMethod ?? "STANDARD"}
                        promoCode={promoCode}
                        email={values.email}
                        deliverTo={deliverTo}
                        pickupPoint={mode === "HOME" ? undefined : DELIVERY_POINT_LABEL[mode]}
                        deliveryNote={values.deliveryNote}
                        billingAddress={values.billingAddress}
                        onEdit={edit}
                      />
                      <section
                        aria-labelledby="withdrawal-heading"
                        className="grid gap-1.5 border-l border-ink/30 pl-4 text-sm"
                      >
                        <h3 id="withdrawal-heading" className="font-medium text-ink">
                          {t("form.withdrawal")}
                        </h3>
                        {withdrawalSummary(lang).map((line) => (
                          <p key={line} className="text-pretty text-ink-muted">
                            {line}
                          </p>
                        ))}
                      </section>
                      <FormRootError />
                      <div className="grid gap-2">
                        <button
                          type="submit"
                          disabled={creating}
                          aria-busy={creating || undefined}
                          className={stepAction("lime")}
                        >
                          {t(creating ? "form.preparing" : "form.buyNow")}
                          {creating ? (
                            <span
                              aria-hidden
                              className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
                            />
                          ) : (
                            <Arrow className={actionArrow} />
                          )}
                        </button>
                        <p className="max-w-prose text-xs text-ink-muted">{t("form.buyNowNote")}</p>
                      </div>
                    </div>
                  );
                default:
                  return (
                    <div className="grid gap-6">
                      <StepHeading title={t("step.paymentTitle")} />
                      <PaymentNotice provider={paymentProvider} />
                      {payment}
                    </div>
                  );
              }
            }}
          </StepStage>
        </div>
      </form>
    </FormProvider>
  );
}
