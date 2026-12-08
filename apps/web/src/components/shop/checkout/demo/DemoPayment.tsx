"use client";

import {
  CARD_BRAND_LABEL,
  cardBrand,
  CHECKOUT_PAYMENT_METHODS,
  DEMO_TEST_CARDS,
  DEMO_TEST_IBANS,
  type DemoConfirmResponse,
  type DemoPaymentInput,
  digitsOnly,
  PAYMENT_METHOD_INFO,
  type PaymentMethod,
} from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import { type KeyboardEvent, type ReactNode, useId, useState } from "react";

import { Disclosure } from "@/components/account/settings/Disclosure";
import { useUser } from "@/components/providers/AuthProvider";
import { Arrow } from "@/components/shop/home/Arrow";
import {
  CopyButton,
  type TestCredential,
  TestCredentialList,
  useTestCredentials,
} from "@/components/shop/payments/TestCredentials";
import { formatCents } from "@/components/shop/PriceTag";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { paymentKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

import { actionArrow, stepAction, textAction } from "../checkout-styles";
import {
  type CardFormValues,
  cardPayment,
  cvcLength,
  type FieldErrors,
  formatCardInput,
  formatExpiryInput,
  formatIbanInput,
  type SepaFormValues,
  sepaPayment,
} from "./demo-payment";
import {
  RedirectProviderDialog,
  ThreeDSecureDialog,
  WalletSheetDialog,
} from "./DemoProviderDialogs";

type Choice = PaymentMethod | `saved:${string}`;
type Answer = Pick<DemoConfirmResponse, "status" | "message">;

export interface DemoPaymentProps {
  /** What this payment takes (after gift cards); 0 = gift cards pay it all. */
  amountCents: number;
  /** Shown on the simulated PayPal / Klarna page. */
  email: string;
  /** Prefills the card holder / account holder. */
  holderName: string;
  /** Sends one attempt to the server and resolves to the bank's answer. */
  confirm: (payment: DemoPaymentInput) => Promise<Answer>;
  onSucceeded: () => void;
  /** The pay button's words: "Pay 12,00 €" or "Buy for 25,00 €" (a gift card). */
  payVerb?: "pay" | "buy";
}

/**
 * ★ The demo provider's payment step (CHECKLIST 25.8), the counterpart of Stripe's
 * Payment Element: card (with 3-D Secure), PayPal, Apple Pay, Google Pay, SEPA Direct
 * Debit, Klarna, and the signed-in reader's saved methods. Each method runs its real
 * flow, simulated: a card can ask for 3-D Secure, PayPal and Klarna "redirect" to an
 * approval page, the wallets open a payment sheet, SEPA needs an accepted mandate. The
 * server decides the outcome and the amount; this only collects what the method needs.
 *
 * Inside checkout's own <form>, so it has none of its own: Enter in a field pays here
 * instead of submitting the order form again.
 */
export function DemoPayment({
  amountCents,
  email,
  holderName,
  confirm,
  onSucceeded,
  payVerb = "pay",
}: DemoPaymentProps) {
  const { user } = useUser();
  const t = useT();
  const localize = useLocalizeMessage();
  const saved = useQuery({
    queryKey: paymentKeys.methods(user?.id ?? ""),
    queryFn: ({ signal }) => endpoint("payments.methods", { signal }),
    enabled: Boolean(user),
  });
  const savedMethods = saved.data?.methods ?? [];

  const [choice, setChoice] = useState<Choice | null>(null);
  const selected: Choice = choice ?? (savedMethods[0] ? `saved:${savedMethods[0].id}` : "card");
  const [card, setCard] = useState<CardFormValues>({
    number: "",
    expiry: "",
    cvc: "",
    holder: holderName,
  });
  const [sepa, setSepa] = useState<SepaFormValues>({
    iban: "",
    holder: holderName,
    mandateAccepted: false,
  });
  const [save, setSave] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<DemoPaymentInput | null>(null);
  const [dialog, setDialog] = useState<"provider" | "wallet" | null>(null);

  const send = async (payment: DemoPaymentInput) => {
    setBusy(true);
    setMessage(null);
    try {
      const answer = await confirm(payment);
      if (answer.status === "succeeded") return onSucceeded();
      if (answer.status === "requires_action") return setChallenge(payment);
      setMessage(answer.message ? localize(answer.message) : t("pay.failed"));
    } catch (error) {
      setMessage(error instanceof ApiError ? localize(error.message) : t("pay.couldntComplete"));
    } finally {
      setBusy(false);
    }
  };

  const pay = () => {
    setErrors({});
    if (amountCents === 0) return void send({ method: "gift_card" });
    if (selected.startsWith("saved:")) {
      return void send({ method: "saved", savedMethodId: selected.slice("saved:".length) });
    }
    switch (selected as PaymentMethod) {
      case "card": {
        const result = cardPayment(card, save && Boolean(user));
        return "errors" in result ? setErrors(result.errors) : void send(result.payment);
      }
      case "sepa_debit": {
        const result = sepaPayment(sepa, save && Boolean(user));
        return "errors" in result ? setErrors(result.errors) : void send(result.payment);
      }
      case "paypal":
      case "klarna":
        return setDialog("provider");
      case "apple_pay":
      case "google_pay":
        return setDialog("wallet");
      default:
        return undefined;
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLInputElement;
    if (
      event.key === "Enter" &&
      target.tagName === "INPUT" &&
      !["checkbox", "radio"].includes(target.type)
    ) {
      event.preventDefault();
      pay();
    }
  };

  if (amountCents === 0) {
    return (
      <div className="grid gap-3" onKeyDown={onKeyDown}>
        <p className="border-l-2 border-ink pl-3 text-sm">{t("pay.covered")}</p>
        {message && <ErrorMessage>{message}</ErrorMessage>}
        <PayButton busy={busy} onClick={pay}>
          {t("pay.placeOrder")}
        </PayButton>
      </div>
    );
  }

  const method = selected.startsWith("saved:") ? null : (selected as PaymentMethod);
  const brand = cardBrand(card.number);
  const canSave = Boolean(user) && (method === "card" || method === "sepa_debit");

  return (
    <div className="grid gap-5" onKeyDown={onKeyDown}>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm text-ink">{t("pay.method")}</legend>
        {savedMethods.map((m) => (
          <MethodOption
            key={m.id}
            value={`saved:${m.id}`}
            selected={selected}
            onSelect={setChoice}
            label={m.label}
            hint={
              m.expMonth && m.expYear
                ? t("pay.savedExpires", {
                    date: `${String(m.expMonth).padStart(2, "0")}/${String(m.expYear).slice(-2)}`,
                  })
                : t("pay.saved")
            }
          />
        ))}
        {CHECKOUT_PAYMENT_METHODS.map((m) => (
          <MethodOption
            key={m}
            value={m}
            selected={selected}
            onSelect={setChoice}
            label={t(`method.${m}`)}
            hint={t(`method.${m}.note`)}
          >
            {m === "card" && method === "card" && (
              <div className="grid gap-3 pt-3 sm:grid-cols-2">
                <Field label={t("card.number")} error={errors.number} className="sm:col-span-2">
                  {(id, invalid) => (
                    <div className="relative">
                      <Input
                        id={id}
                        aria-invalid={invalid}
                        inputMode="numeric"
                        autoComplete="cc-number"
                        placeholder="1234 1234 1234 1234"
                        value={card.number}
                        onChange={(e) =>
                          setCard({ ...card, number: formatCardInput(e.target.value) })
                        }
                        className="pr-28 font-mono"
                      />
                      {digitsOnly(card.number).length >= 2 && (
                        <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-ink-muted">
                          {brand === "unknown" ? t("card.brand.unknown") : CARD_BRAND_LABEL[brand]}
                        </span>
                      )}
                    </div>
                  )}
                </Field>
                <Field label={t("card.expiry")} error={errors.expiry}>
                  {(id, invalid) => (
                    <Input
                      id={id}
                      aria-invalid={invalid}
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      placeholder={t("card.expiryPlaceholder")}
                      value={card.expiry}
                      onChange={(e) =>
                        setCard({ ...card, expiry: formatExpiryInput(e.target.value) })
                      }
                    />
                  )}
                </Field>
                <Field label={t("card.cvc")} error={errors.cvc}>
                  {(id, invalid) => (
                    <Input
                      id={id}
                      aria-invalid={invalid}
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      placeholder={"•".repeat(cvcLength(card.number))}
                      maxLength={cvcLength(card.number)}
                      value={card.cvc}
                      onChange={(e) => setCard({ ...card, cvc: digitsOnly(e.target.value) })}
                    />
                  )}
                </Field>
                <Field label={t("card.holder")} error={errors.holder} className="sm:col-span-2">
                  {(id, invalid) => (
                    <Input
                      id={id}
                      aria-invalid={invalid}
                      autoComplete="cc-name"
                      value={card.holder}
                      onChange={(e) => setCard({ ...card, holder: e.target.value })}
                    />
                  )}
                </Field>
                <TestCredentials
                  className="sm:col-span-2"
                  rows={DEMO_TEST_CARDS.map((c) => ({
                    key: c.number,
                    label: localize(c.label),
                    value: c.number,
                    onUse: () =>
                      setCard({
                        ...card,
                        number: c.number,
                        expiry: "12 / 34",
                        cvc: "123",
                        // A fictional name too, so one click gives a form ready to pay.
                        holder: card.holder || t("methods.try.nameValue"),
                      }),
                  }))}
                  extra={["name", "expiry", "cvc"]}
                />
              </div>
            )}
            {m === "sepa_debit" && method === "sepa_debit" && (
              <div className="grid gap-3 pt-3">
                <Field label={t("sepa.iban")} error={errors.iban}>
                  {(id, invalid) => (
                    <Input
                      id={id}
                      aria-invalid={invalid}
                      autoComplete="off"
                      placeholder="DE00 0000 0000 0000 0000 00"
                      value={sepa.iban}
                      onChange={(e) => setSepa({ ...sepa, iban: formatIbanInput(e.target.value) })}
                      className="font-mono"
                    />
                  )}
                </Field>
                <Field label={t("sepa.holder")} error={errors.holder}>
                  {(id, invalid) => (
                    <Input
                      id={id}
                      aria-invalid={invalid}
                      value={sepa.holder}
                      onChange={(e) => setSepa({ ...sepa, holder: e.target.value })}
                    />
                  )}
                </Field>
                <div className="grid gap-1">
                  <Checkbox
                    label={t("sepa.accept")}
                    description={t("sepa.mandate")}
                    checked={sepa.mandateAccepted}
                    onChange={(e) => setSepa({ ...sepa, mandateAccepted: e.target.checked })}
                  />
                  {errors.mandateAccepted && (
                    <p className="text-xs text-danger">{localize(errors.mandateAccepted)}</p>
                  )}
                </div>
                <TestCredentials
                  rows={DEMO_TEST_IBANS.map((test) => ({
                    key: test.iban,
                    label: localize(test.label),
                    value: test.iban,
                    onUse: () =>
                      setSepa({
                        ...sepa,
                        iban: test.iban,
                        holder: sepa.holder || t("methods.try.nameValue"),
                      }),
                  }))}
                  extra={["name"]}
                />
              </div>
            )}
            {(m === "paypal" || m === "klarna") && method === m && (
              <p className="pt-2 text-xs text-ink-muted">
                {t("pay.redirectNote", { provider: PAYMENT_METHOD_INFO[m].label })}
              </p>
            )}
          </MethodOption>
        ))}
      </fieldset>

      {canSave && (
        <Checkbox
          label={t(method === "card" ? "pay.saveCard" : "pay.saveAccount")}
          description={t("pay.saveHint")}
          checked={save}
          onChange={(e) => setSave(e.target.checked)}
        />
      )}

      {message && <ErrorMessage>{message}</ErrorMessage>}

      <PayButton busy={busy} onClick={pay}>
        {method === "paypal" || method === "klarna"
          ? t("pay.continueTo", { provider: PAYMENT_METHOD_INFO[method].label })
          : method === "apple_pay" || method === "google_pay"
            ? t(payVerb === "buy" ? "pay.buyWith" : "pay.payWith", {
                wallet: PAYMENT_METHOD_INFO[method].label,
              })
            : t(payVerb === "buy" ? "pay.buyFor" : "pay.pay", { amount: formatCents(amountCents) })}
      </PayButton>

      <ThreeDSecureDialog
        open={challenge !== null}
        amountCents={amountCents}
        cardLabel={`${brand === "unknown" ? t("card.brand.unknown") : CARD_BRAND_LABEL[brand]} •••• ${digitsOnly(card.number).slice(-4)}`}
        onAnswer={(answer) => {
          const payment = challenge;
          setChallenge(null);
          if (answer && payment?.method === "card") void send({ ...payment, threeDSecure: answer });
        }}
      />
      {(method === "paypal" || method === "klarna") && (
        <RedirectProviderDialog
          open={dialog === "provider"}
          provider={method}
          amountCents={amountCents}
          email={email}
          onAnswer={(answer) => {
            setDialog(null);
            if (!answer) return;
            void send(
              method === "klarna"
                ? { method, approval: answer.approval, plan: answer.plan ?? "pay_later" }
                : { method, approval: answer.approval },
            );
          }}
        />
      )}
      {(method === "apple_pay" || method === "google_pay") && (
        <WalletSheetDialog
          open={dialog === "wallet"}
          wallet={method}
          amountCents={amountCents}
          onAnswer={(approval) => {
            setDialog(null);
            if (approval) void send({ method, approval });
          }}
        />
      )}
    </div>
  );
}

function MethodOption({
  value,
  selected,
  onSelect,
  label,
  hint,
  children,
}: {
  value: Choice;
  selected: Choice;
  onSelect: (value: Choice) => void;
  label: string;
  hint: string;
  children?: ReactNode;
}) {
  const checked = value === selected;
  return (
    <div
      className={cn(
        "border border-line px-4 py-3 transition-[border-color,background-color] duration-[180ms] ease-page",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink",
        checked ? "border-ink bg-surface/60" : "hover:border-ink/50",
      )}
    >
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="radio"
          name="demo-payment-method"
          value={value}
          checked={checked}
          onChange={() => onSelect(value)}
          className="mt-0.5 size-4 shrink-0 accent-ink"
        />
        <span className="grid">
          <span className="text-sm font-medium text-ink">{label}</span>
          <span className="text-xs text-ink-muted">{hint}</span>
        </span>
      </label>
      {checked && children}
    </div>
  );
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error: string | undefined;
  className?: string;
  children: (id: string, invalid: boolean) => ReactNode;
}) {
  const id = useId();
  const localize = useLocalizeMessage();
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-sm text-ink">
        {label}
      </label>
      {children(id, Boolean(error))}
      {error && <p className="text-xs text-danger">{localize(error)}</p>}
    </div>
  );
}

/**
 * ★ "Test payment details" inside the method: the demo's test cards (or IBANs), each with
 * what it does, a copy control and "Use", which fills the form (never sends it); then the
 * example name, expiry and CVC to copy. Folds like the account's disclosures (250ms).
 */
function TestCredentials({
  rows,
  extra,
  className,
}: {
  rows: { key: string; label: string; value: string; onUse: () => void }[];
  extra: TestCredential["id"][];
  className?: string;
}) {
  const t = useT();
  const shared = useTestCredentials().filter((r) => extra.includes(r.id));
  return (
    <Disclosure label={t("pay.testDetails")} className={className}>
      <dl className="grid text-sm text-ink">
        {rows.map((row) => (
          <div
            key={row.key}
            className="grid gap-x-4 border-b border-line py-1.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
          >
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className="flex flex-wrap items-center gap-x-2">
              <span className="font-mono select-all">{row.value}</span>
              <CopyButton value={row.value} label={row.label} />
              <button type="button" onClick={row.onUse} className={cn(textAction, "text-xs")}>
                {t("pay.useTest")}
                <span className="sr-only"> {row.value}</span>
              </button>
            </dd>
          </div>
        ))}
      </dl>
      <TestCredentialList rows={shared} />
    </Disclosure>
  );
}

/** The step's one action: tall, ink, an arrow; a spinner and busy while the bank answers. */
function PayButton({
  busy,
  onClick,
  children,
}: {
  busy: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-busy={busy || undefined}
      className={cn(stepAction(), "w-full sm:w-auto")}
    >
      {children}
      {busy ? (
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
        />
      ) : (
        <Arrow className={actionArrow} />
      )}
    </button>
  );
}

function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="border-l-2 border-danger bg-danger/[0.05] px-3 py-2 text-sm text-danger"
    >
      {children}
    </p>
  );
}
