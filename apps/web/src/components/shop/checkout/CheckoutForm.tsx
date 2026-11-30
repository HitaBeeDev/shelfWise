"use client";

import {
  type Address,
  type CheckoutInput,
  checkoutInputSchema,
  DELIVERY_NOTE_MAX,
  DELIVERY_POINT_LABEL,
  type DeliveryPointType,
  type PaymentProvider,
  pickupPointAddress,
  SHIPPING_COUNTRIES,
  type ShippingMethod,
} from "@shelfwise/shared";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type FieldPath, FormProvider, useWatch } from "react-hook-form";

import { useSavedAddresses } from "@/components/account/use-saved-addresses";
import { AddressFields } from "@/components/form/AddressFields";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { useUser } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { withdrawalSummary } from "@/content/withdrawal";
import { Link, useLang, useLocalizeMessage, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { applyServerErrors, collectPaths, useZodForm } from "@/lib/forms";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { CheckoutProgress } from "./CheckoutProgress";
import { CheckoutStep } from "./CheckoutStep";
import { PaymentNotice } from "./PaymentNotice";
import { PickupPointFields } from "./PickupPointFields";
import { fillAddress, SaveAddressOption, SavedAddressPicker } from "./SavedAddressPicker";
import { ShippingMethodField } from "./ShippingMethodField";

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

const METHOD_LABEL: Record<ShippingMethod, MessageKey> = {
  STANDARD: "method.STANDARD",
  EXPRESS: "method.EXPRESS",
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

  const state = (i: number): "done" | "current" | "upcoming" =>
    i < step ? "done" : i === step ? "current" : "upcoming";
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

  return (
    <FormProvider {...form}>
      <form
        noValidate
        aria-label={t("form.label")}
        className="grid gap-4"
        // Enter means "Continue" for the current step, never "submit everything".
        onSubmit={(event) => {
          event.preventDefault();
          void (step < STEPS.length - 1 ? next() : finish());
        }}
      >
        <CheckoutProgress
          current={Math.min(step, PAYMENT_STEP)}
          titles={[...STEPS.map((s) => t(s.title)), t("step.payment")]}
        />
        <CheckoutStep
          number={1}
          title={t("step.email")}
          state={state(0)}
          summary={values.email}
          onEdit={() => edit(0)}
        >
          <FormField name="email" label={t("common.email")} hint={t("form.emailHint")} required>
            {(field) => <Input type="email" autoComplete="email" {...field} />}
          </FormField>
          <Button type="submit" className="justify-self-start">
            {t("form.continue")}
          </Button>
        </CheckoutStep>

        <CheckoutStep
          number={2}
          title={t("step.shippingAddress")}
          state={state(1)}
          summary={
            deliverTo && (
              <>
                <AddressLine address={deliverTo} />
                {values.deliveryNote && (
                  <span className="block">
                    {t("form.noteForDriver", { note: values.deliveryNote })}
                  </span>
                )}
                <span className="block">
                  {values.billingAddress ? (
                    <>
                      {t("form.billing")} <AddressLine address={values.billingAddress} />
                    </>
                  ) : (
                    t("form.billingSame")
                  )}
                </span>
              </>
            )
          }
          onEdit={() => edit(1)}
        >
          {/* ★ Where it goes (CHECKLIST 25.7): home, or a DHL pickup point (demo). */}
          <fieldset className="grid gap-2 sm:grid-cols-3">
            <legend className="mb-1 text-sm font-medium text-ink">{t("form.deliverTo")}</legend>
            {DELIVERY_MODES.map((m) => (
              <label
                key={m}
                className={cn(
                  "grid cursor-pointer gap-0.5 rounded-sm border border-line-strong bg-surface px-3 py-2",
                  "has-checked:border-ink has-checked:ring-1 has-checked:ring-ink",
                  "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                )}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="delivery-mode"
                    value={m}
                    checked={mode === m}
                    onChange={() => setMode(m)}
                    className="size-4 accent-accent"
                  />
                  <span className="text-sm font-medium text-ink">{t(`mode.${m}`)}</span>
                </span>
                <span className="pl-6 text-xs text-ink-muted">{t(`mode.${m}.hint`)}</span>
              </label>
            ))}
          </fieldset>
          {mode === "HOME" ? (
            <>
              <SavedAddressPicker prefix="shippingAddress" addresses={saved} />
              <AddressFields prefix="shippingAddress" section="shipping" />
              {user && (
                <SaveAddressOption
                  prefix="shippingAddress"
                  addresses={saved}
                  checked={save.shippingAddress}
                  onChange={(v) => setSave((s) => ({ ...s, shippingAddress: v }))}
                />
              )}
              <FormField
                name="deliveryNote"
                label={t("form.deliveryNote")}
                hint={t("form.deliveryNoteHint", { max: DELIVERY_NOTE_MAX })}
              >
                {(field) => <Textarea rows={2} maxLength={DELIVERY_NOTE_MAX} {...field} />}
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
                  ? { ...EMPTY_ADDRESS, country: form.getValues("shippingAddress.country") }
                  : null,
              );
              if (!on) form.clearErrors("billingAddress");
            }}
            label={t("form.separateBilling")}
            description={t("form.separateBillingHint")}
          />
          {separateBilling && (
            <fieldset className="grid gap-4 rounded-md border border-line p-4">
              <legend className="px-1 text-sm font-medium text-ink">
                {t("form.billingAddress")}
              </legend>
              <SavedAddressPicker prefix="billingAddress" addresses={saved} />
              <AddressFields prefix="billingAddress" section="billing" />
              {user && (
                <SaveAddressOption
                  prefix="billingAddress"
                  addresses={saved}
                  checked={save.billingAddress}
                  onChange={(v) => setSave((s) => ({ ...s, billingAddress: v }))}
                />
              )}
            </fieldset>
          )}
          <Button type="submit" className="justify-self-start">
            {t("form.continue")}
          </Button>
        </CheckoutStep>

        <CheckoutStep
          number={3}
          title={t("step.shippingMethod")}
          state={state(2)}
          summary={values.shippingMethod && t(METHOD_LABEL[values.shippingMethod])}
          onEdit={() => edit(2)}
        >
          <ShippingMethodField
            subtotalCents={subtotalCents}
            expressUnavailable={
              mode === "HOME"
                ? undefined
                : t("form.expressNot", { point: DELIVERY_POINT_LABEL[mode] })
            }
          />
          <Button type="submit" className="justify-self-start">
            {t("form.continue")}
          </Button>
        </CheckoutStep>

        {/* ★ Review and order (CHECKLIST 25.7): everything once more, the withdrawal terms, then "Buy now". */}
        <CheckoutStep number={4} title={t("step.reviewOrder")} state={state(3)}>
          <dl className="grid gap-3 text-sm">
            <ReviewRow term={t("common.email")}>{values.email}</ReviewRow>
            <ReviewRow
              term={
                mode === "HOME"
                  ? t("form.deliverTo")
                  : t("form.pickUpAt", { point: DELIVERY_POINT_LABEL[mode] })
              }
            >
              {deliverTo && <AddressLine address={deliverTo} />}
            </ReviewRow>
            {values.deliveryNote && (
              <ReviewRow term={t("form.noteForDriverTerm")}>{values.deliveryNote}</ReviewRow>
            )}
            <ReviewRow term={t("form.billingAddress")}>
              {values.billingAddress ? (
                <AddressLine address={values.billingAddress} />
              ) : (
                t("form.same")
              )}
            </ReviewRow>
            <ReviewRow term={t("form.shipping")}>
              {values.shippingMethod && t(METHOD_LABEL[values.shippingMethod])}
            </ReviewRow>
          </dl>
          <section
            aria-labelledby="withdrawal-heading"
            className="grid gap-1.5 rounded-sm border border-line bg-surface-sunken p-4 text-sm"
          >
            <h3 id="withdrawal-heading" className="font-medium text-ink">
              {t("form.withdrawal")}
            </h3>
            {withdrawalSummary(lang).map((line) => (
              <p key={line} className="text-pretty text-ink-muted">
                {line}
              </p>
            ))}
            <p>
              <Link
                href={routes.withdrawal()}
                target="_blank"
                className="text-accent underline-offset-4 hover:underline"
              >
                {t("form.withdrawalLink")}
              </Link>
            </p>
          </section>
          <FormRootError />
          <div className="grid gap-1.5">
            <Button type="submit" size="lg" loading={creating} className="justify-self-start">
              {t(creating ? "form.preparing" : "form.buyNow")}
            </Button>
            <p className="text-xs text-ink-muted">{t("form.buyNowNote")}</p>
          </div>
        </CheckoutStep>

        <CheckoutStep
          number={5}
          title={t("step.payment")}
          state={step >= PAYMENT_STEP ? "current" : "upcoming"}
        >
          <PaymentNotice provider={paymentProvider} />
          {payment}
        </CheckoutStep>
      </form>
    </FormProvider>
  );
}

function ReviewRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[10rem_1fr]">
      <dt className="text-ink-muted">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

/** One address as a line, for a finished step's summary. */
function AddressLine({ address }: { address: Partial<Address> }) {
  const t = useT();
  const country = SHIPPING_COUNTRIES.some((c) => c.code === address.country)
    ? t(`country.${address.country!}`)
    : address.country;
  return (
    <address className="inline not-italic">
      {address.fullName}, {address.line1}
      {address.line2 ? `, ${address.line2}` : ""}, {address.postalCode} {address.city}, {country}
    </address>
  );
}
