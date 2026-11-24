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

import { useUser } from "@/components/providers/AuthProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { paymentKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

import {
  type CardFormValues,
  cardPayment,
  cvcLength,
  type FieldErrors,
  formatCardInput,
  formatExpiryInput,
  formatIbanInput,
  SEPA_MANDATE,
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
  /** The pay button's words before the amount ("Pay", "Buy gift card"). */
  payVerb?: string;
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
  payVerb = "Pay",
}: DemoPaymentProps) {
  const { user } = useUser();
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
      setMessage(answer.message ?? "The payment didn't go through. Nothing was charged.");
    } catch (error) {
      setMessage(
        error instanceof ApiError
          ? error.message
          : "The payment couldn't be completed. Nothing was charged; please try again.",
      );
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
        <p className="rounded-sm border border-success/40 bg-success-soft px-4 py-3 text-sm">
          Your gift cards cover the whole order: nothing is left to pay.
        </p>
        {message && <ErrorMessage>{message}</ErrorMessage>}
        <Button size="lg" loading={busy} onClick={pay} className="justify-self-start">
          Place order
        </Button>
      </div>
    );
  }

  const method = selected.startsWith("saved:") ? null : (selected as PaymentMethod);
  const brand = cardBrand(card.number);
  const canSave = Boolean(user) && (method === "card" || method === "sepa_debit");

  return (
    <div className="grid gap-5" onKeyDown={onKeyDown}>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Payment method</legend>
        {savedMethods.map((m) => (
          <MethodOption
            key={m.id}
            value={`saved:${m.id}`}
            selected={selected}
            onSelect={setChoice}
            label={m.label}
            hint={
              m.expMonth && m.expYear
                ? `Saved · expires ${String(m.expMonth).padStart(2, "0")}/${String(m.expYear).slice(-2)}`
                : "Saved"
            }
          />
        ))}
        {CHECKOUT_PAYMENT_METHODS.map((m) => (
          <MethodOption
            key={m}
            value={m}
            selected={selected}
            onSelect={setChoice}
            label={PAYMENT_METHOD_INFO[m].label}
            hint={PAYMENT_METHOD_INFO[m].note}
          >
            {m === "card" && method === "card" && (
              <div className="grid gap-3 pt-3 sm:grid-cols-2">
                <Field label="Card number" error={errors.number} className="sm:col-span-2">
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
                          {CARD_BRAND_LABEL[brand]}
                        </span>
                      )}
                    </div>
                  )}
                </Field>
                <Field label="Expiry (MM / YY)" error={errors.expiry}>
                  {(id, invalid) => (
                    <Input
                      id={id}
                      aria-invalid={invalid}
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      placeholder="MM / YY"
                      value={card.expiry}
                      onChange={(e) =>
                        setCard({ ...card, expiry: formatExpiryInput(e.target.value) })
                      }
                    />
                  )}
                </Field>
                <Field label="Security code" error={errors.cvc}>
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
                <Field label="Name on card" error={errors.holder} className="sm:col-span-2">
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
                <TestCredentials className="sm:col-span-2">
                  {DEMO_TEST_CARDS.map((c) => (
                    <li key={c.number}>
                      <button
                        type="button"
                        className="font-mono text-ink underline-offset-2 hover:underline"
                        onClick={() =>
                          setCard({ ...card, number: c.number, expiry: "12 / 30", cvc: "123" })
                        }
                      >
                        {c.number}
                      </button>{" "}
                      · {c.label}
                    </li>
                  ))}
                </TestCredentials>
              </div>
            )}
            {m === "sepa_debit" && method === "sepa_debit" && (
              <div className="grid gap-3 pt-3">
                <Field label="IBAN" error={errors.iban}>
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
                <Field label="Account holder" error={errors.holder}>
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
                    label="I accept the SEPA Direct Debit mandate"
                    description={SEPA_MANDATE}
                    checked={sepa.mandateAccepted}
                    onChange={(e) => setSepa({ ...sepa, mandateAccepted: e.target.checked })}
                  />
                  {errors.mandateAccepted && (
                    <p className="text-xs text-danger">{errors.mandateAccepted}</p>
                  )}
                </div>
                <TestCredentials>
                  {DEMO_TEST_IBANS.map((t) => (
                    <li key={t.iban}>
                      <button
                        type="button"
                        className="font-mono text-ink underline-offset-2 hover:underline"
                        onClick={() => setSepa({ ...sepa, iban: t.iban })}
                      >
                        {t.iban}
                      </button>{" "}
                      · {t.label}
                    </li>
                  ))}
                </TestCredentials>
              </div>
            )}
            {(m === "paypal" || m === "klarna") && method === m && (
              <p className="pt-2 text-xs text-ink-muted">
                You&apos;ll approve the payment on a {PAYMENT_METHOD_INFO[m].label} page (simulated)
                and come back here.
              </p>
            )}
          </MethodOption>
        ))}
      </fieldset>

      {canSave && (
        <Checkbox
          label={
            method === "card" ? "Save this card for next time" : "Save this account for next time"
          }
          description="We keep the brand, the last 4 digits and the expiry date, never the full number."
          checked={save}
          onChange={(e) => setSave(e.target.checked)}
        />
      )}

      {message && <ErrorMessage>{message}</ErrorMessage>}

      <Button
        size="lg"
        loading={busy}
        onClick={pay}
        className="w-full sm:w-auto sm:justify-self-start"
      >
        {method === "paypal" || method === "klarna"
          ? `Continue to ${PAYMENT_METHOD_INFO[method].label}`
          : method === "apple_pay" || method === "google_pay"
            ? `${payVerb} with ${PAYMENT_METHOD_INFO[method].label}`
            : `${payVerb} ${formatCents(amountCents)}`}
      </Button>

      <ThreeDSecureDialog
        open={challenge !== null}
        amountCents={amountCents}
        cardLabel={`${CARD_BRAND_LABEL[brand]} •••• ${digitsOnly(card.number).slice(-4)}`}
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
        "rounded-sm border border-line bg-surface p-3 transition-colors",
        checked && "border-accent bg-accent-soft/30",
      )}
    >
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="radio"
          name="demo-payment-method"
          value={value}
          checked={checked}
          onChange={() => onSelect(value)}
          className="mt-1 accent-accent"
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
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children(id, Boolean(error))}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

function TestCredentials({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <details className={cn("text-xs text-ink-muted", className)}>
      <summary className="cursor-pointer select-none">
        Test details (demo provider, nothing is charged)
      </summary>
      <ul className="mt-2 grid gap-1">{children}</ul>
    </details>
  );
}

function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
    >
      {children}
    </p>
  );
}
