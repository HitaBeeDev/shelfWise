"use client";

import { DELIVERY_POINT_LABEL } from "@shelfwise/shared";
import type { ReactNode } from "react";

import { useT } from "@/i18n/client/use-t";

import { ShippingMethodField } from "../ShippingMethodField";
import { StepHeading } from "../StepStage/StepHeading";
import type { DeliveryMode } from "./CheckoutForm.types";

interface ShippingStepProps {
  subtotalCents: number;
  mode: DeliveryMode;
  action: ReactNode;
}

export function ShippingStep({ subtotalCents, mode, action }: ShippingStepProps) {
  const t = useT();
  return (
    <div className="grid gap-6">
      <StepHeading title={t("step.deliveryTitle")} lead={t("step.deliveryLead")} />
      <ShippingMethodField
        subtotalCents={subtotalCents}
        expressUnavailable={
          mode === "HOME" ? undefined : t("form.expressNot", { point: DELIVERY_POINT_LABEL[mode] })
        }
      />
      {action}
    </div>
  );
}
