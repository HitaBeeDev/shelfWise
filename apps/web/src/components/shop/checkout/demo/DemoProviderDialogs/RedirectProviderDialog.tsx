"use client";

import { useState } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useT } from "@/i18n/client/use-t";

import { AmountRow } from "./AmountRow";
import { SimulatedNote } from "./SimulatedNote";

export const PROVIDER = {
  paypal: { name: "PayPal", what: "sim.paypal" },
  klarna: { name: "Klarna", what: "sim.klarna" },
} as const;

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
