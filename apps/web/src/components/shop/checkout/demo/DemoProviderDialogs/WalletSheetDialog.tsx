"use client";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useT } from "@/i18n/client/use-t";

import { AmountRow } from "./AmountRow";
import { SimulatedNote } from "./SimulatedNote";

export const WALLET = {
  apple_pay: { name: "Apple Pay", confirm: "walletSheet.faceId" },
  google_pay: { name: "Google Pay", confirm: "common.continue" },
} as const;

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
