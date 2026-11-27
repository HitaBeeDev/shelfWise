"use client";

import { useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useT } from "@/i18n/client";

/*
 * ★ The "outside" steps of a payment, simulated (CHECKLIST 25.8): the bank's 3-D Secure
 * page, PayPal's and Klarna's approval pages (a redirect, then back), and the Apple Pay /
 * Google Pay payment sheet. In production these are the provider's own pages; here each
 * is a dialog that says plainly it is a simulation, with the same two outcomes the real
 * page has. No provider branding: plain text labels only.
 */

function SimulatedNote({ what }: { what: string }) {
  const t = useT();
  return (
    <p className="rounded-sm border border-dashed border-line-strong px-3 py-2 text-xs text-ink-muted">
      {t("sim.note", { what })}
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
  const t = useT();
  return (
    <Dialog
      open={open}
      onClose={() => onAnswer(null)}
      title={t("3ds.title")}
      description={t("3ds.description", { card: cardLabel })}
      footer={
        <>
          <Button variant="secondary" onClick={() => onAnswer("fail")}>
            {t("3ds.fail")}
          </Button>
          <Button onClick={() => onAnswer("complete")}>{t("3ds.complete")}</Button>
        </>
      }
    >
      <SimulatedNote what={t("sim.3ds")} />
      <AmountRow label={t("3ds.merchant")} amountCents={amountCents} />
      <p className="text-sm text-ink-muted">{t("3ds.body")}</p>
    </Dialog>
  );
}

const PROVIDER = {
  paypal: { name: "PayPal", what: "sim.paypal" },
  klarna: { name: "Klarna", what: "sim.klarna" },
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
  const t = useT();
  return (
    <Dialog
      open={open}
      onClose={() => onAnswer(null)}
      title={t("sim.simulated", { name })}
      description={t("redirect.signedIn", { email })}
      footer={
        <>
          <Button variant="secondary" onClick={() => onAnswer({ approval: "cancel" })}>
            {t("redirect.cancel")}
          </Button>
          <Button onClick={() => onAnswer({ approval: "approve", plan })}>
            {t(provider === "klarna" ? "redirect.confirm" : "redirect.agree")}
          </Button>
        </>
      }
    >
      <SimulatedNote what={t(what)} />
      <AmountRow label={t("redirect.payShelfwise")} amountCents={amountCents} />
      {provider === "klarna" ? (
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">{t("redirect.how")}</legend>
          {(
            [
              ["pay_later", t("redirect.later"), t("redirect.laterHint")],
              [
                "pay_in_3",
                t("redirect.in3"),
                t("redirect.in3Hint", { amount: formatCents(instalment) }),
              ],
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
        <p className="text-sm text-ink-muted">{t("redirect.balance", { name })}</p>
      )}
    </Dialog>
  );
}

const WALLET = {
  apple_pay: { name: "Apple Pay", confirm: "walletSheet.faceId" },
  google_pay: { name: "Google Pay", confirm: "common.continue" },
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
  const t = useT();
  return (
    <Dialog
      open={open}
      onClose={() => onAnswer(null)}
      title={t("sim.simulated", { name })}
      footer={
        <>
          <Button variant="secondary" onClick={() => onAnswer("cancel")}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => onAnswer("approve")}>{t(confirm)}</Button>
        </>
      }
    >
      <SimulatedNote what={t("sim.sheet", { name })} />
      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between border-b border-line pb-2">
          <dt className="text-ink-muted">{t("walletSheet.card")}</dt>
          <dd>{t("walletSheet.demoCard")}</dd>
        </div>
        <div className="flex justify-between border-b border-line pb-2">
          <dt className="text-ink-muted">{t("walletSheet.pay")}</dt>
          <dd>{t("3ds.merchant")}</dd>
        </div>
      </dl>
      <AmountRow label={t("common.total")} amountCents={amountCents} />
      <p className="text-xs text-ink-muted">{t("walletSheet.token")}</p>
    </Dialog>
  );
}
