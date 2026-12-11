"use client";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useT } from "@/i18n/client/use-t";

import { AmountRow } from "./AmountRow";
import { SimulatedNote } from "./SimulatedNote";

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
