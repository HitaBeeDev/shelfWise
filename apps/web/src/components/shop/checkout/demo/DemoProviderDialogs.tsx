"use client";

import { useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

/*
 * ★ The "outside" steps of a payment, simulated (CHECKLIST 25.8): the bank's 3-D Secure
 * page, PayPal's and Klarna's approval pages (a redirect, then back), and the Apple Pay /
 * Google Pay payment sheet. In production these are the provider's own pages; here each
 * is a dialog that says plainly it is a simulation, with the same two outcomes the real
 * page has. No provider branding: plain text labels only.
 */

function SimulatedNote({ what }: { what: string }) {
  return (
    <p className="rounded-sm border border-dashed border-line-strong px-3 py-2 text-xs text-ink-muted">
      Simulated {what} for this demo shop. In a live shop this would be the provider&apos;s own
      page; nothing is charged.
    </p>
  );
}

function AmountRow({ label, amountCents }: { label: string; amountCents: number }) {
  return (
    <div className="flex items-baseline justify-between rounded-sm bg-surface-sunken px-4 py-3">
      <span className="text-sm text-ink-muted">{label}</span>
      <span className="font-serif text-2xl font-semibold tabular-nums">
        {formatCents(amountCents)}
      </span>
    </div>
  );
}

/** The card issuer's 3-D Secure challenge (SCA, PSD2). */
export function ThreeDSecureDialog({
  open,
  amountCents,
  cardLabel,
  onAnswer,
}: {
  open: boolean;
  amountCents: number;
  cardLabel: string;
  onAnswer: (answer: "complete" | "fail" | null) => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={() => onAnswer(null)}
      title="Confirm this payment"
      description={`Your bank asks you to confirm the payment with ${cardLabel}.`}
      footer={
        <>
          <Button variant="secondary" onClick={() => onAnswer("fail")}>
            Fail authentication
          </Button>
          <Button onClick={() => onAnswer("complete")}>Complete authentication</Button>
        </>
      }
    >
      <SimulatedNote what="3-D Secure page" />
      <AmountRow label="Shelfwise (demo)" amountCents={amountCents} />
      <p className="text-sm text-ink-muted">
        Normally you&apos;d approve this in your banking app or with a one-time code (Strong
        Customer Authentication, PSD2).
      </p>
    </Dialog>
  );
}

const PROVIDER = {
  paypal: { name: "PayPal", what: "PayPal approval page" },
  klarna: { name: "Klarna", what: "Klarna checkout" },
} as const;

/** PayPal / Klarna: the redirect to approve the payment, and back. */
export function RedirectProviderDialog({
  open,
  provider,
  amountCents,
  email,
  onAnswer,
}: {
  open: boolean;
  provider: keyof typeof PROVIDER;
  amountCents: number;
  email: string;
  onAnswer: (
    answer: { approval: "approve" | "cancel"; plan?: "pay_later" | "pay_in_3" } | null,
  ) => void;
}) {
  const [plan, setPlan] = useState<"pay_later" | "pay_in_3">("pay_later");
  const { name, what } = PROVIDER[provider];
  const instalment = Math.ceil(amountCents / 3);
  return (
    <Dialog
      open={open}
      onClose={() => onAnswer(null)}
      title={`${name} (simulated)`}
      description={`Signed in as ${email}`}
      footer={
        <>
          <Button variant="secondary" onClick={() => onAnswer({ approval: "cancel" })}>
            Cancel and return to Shelfwise
          </Button>
          <Button onClick={() => onAnswer({ approval: "approve", plan })}>
            {provider === "klarna" ? "Confirm" : "Agree and pay"}
          </Button>
        </>
      }
    >
      <SimulatedNote what={what} />
      <AmountRow label="Pay Shelfwise (demo)" amountCents={amountCents} />
      {provider === "klarna" ? (
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">How do you want to pay?</legend>
          {(
            [
              ["pay_later", "Pay in 30 days", "Invoice, nothing to pay today"],
              ["pay_in_3", "Pay in 3", `3 interest-free payments of ${formatCents(instalment)}`],
            ] as const
          ).map(([value, label, hint]) => (
            <label
              key={value}
              className="flex cursor-pointer items-start gap-3 rounded-sm border border-line p-3 has-checked:border-accent has-checked:bg-accent-soft/40"
            >
              <input
                type="radio"
                name="klarna-plan"
                value={value}
                checked={plan === value}
                onChange={() => setPlan(value)}
                className="mt-1 accent-accent"
              />
              <span className="grid">
                <span className="text-sm font-medium">{label}</span>
                <span className="text-xs text-ink-muted">{hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <p className="text-sm text-ink-muted">
          Paid from your {name} balance or the card in your account. You come back to the shop once
          you agree.
        </p>
      )}
    </Dialog>
  );
}

const WALLET = {
  apple_pay: { name: "Apple Pay", confirm: "Confirm with Face ID" },
  google_pay: { name: "Google Pay", confirm: "Continue" },
} as const;

/** Apple Pay / Google Pay: the payment sheet with a card from the wallet. */
export function WalletSheetDialog({
  open,
  wallet,
  amountCents,
  onAnswer,
}: {
  open: boolean;
  wallet: keyof typeof WALLET;
  amountCents: number;
  onAnswer: (approval: "approve" | "cancel" | null) => void;
}) {
  const { name, confirm } = WALLET[wallet];
  return (
    <Dialog
      open={open}
      onClose={() => onAnswer(null)}
      title={`${name} (simulated)`}
      footer={
        <>
          <Button variant="secondary" onClick={() => onAnswer("cancel")}>
            Cancel
          </Button>
          <Button onClick={() => onAnswer("approve")}>{confirm}</Button>
        </>
      }
    >
      <SimulatedNote what={`${name} payment sheet`} />
      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between border-b border-line pb-2">
          <dt className="text-ink-muted">Card</dt>
          <dd>Visa •••• 1881 (demo wallet)</dd>
        </div>
        <div className="flex justify-between border-b border-line pb-2">
          <dt className="text-ink-muted">Pay</dt>
          <dd>Shelfwise (demo)</dd>
        </div>
      </dl>
      <AmountRow label="Total" amountCents={amountCents} />
      <p className="text-xs text-ink-muted">
        The wallet hands the shop a one-time card token, never the card number.
      </p>
    </Dialog>
  );
}
