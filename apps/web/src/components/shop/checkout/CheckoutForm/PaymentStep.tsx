"use client";

import type { PaymentProvider } from "@shelfwise/shared";
import type { ReactNode } from "react";

import { useT } from "@/i18n/client/use-t";

import { PaymentNotice } from "../PaymentNotice";
import { StepHeading } from "../StepStage/StepHeading";

export function PaymentStep({
  provider,
  payment,
}: {
  provider?: PaymentProvider;
  payment: ReactNode;
}) {
  const t = useT();
  return (
    <div className="grid gap-6">
      <StepHeading title={t("step.paymentTitle")} />
      <PaymentNotice provider={provider} />
      {payment}
    </div>
  );
}
