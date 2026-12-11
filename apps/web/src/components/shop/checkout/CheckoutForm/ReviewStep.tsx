"use client";

import { type CartItem, DELIVERY_POINT_LABEL, type OrderTotals } from "@shelfwise/shared";

import { FormRootError } from "@/components/form/FormRootError";
import { useT } from "@/i18n/client/use-t";

import { ReviewReceipt } from "../ReviewReceipt/ReviewReceipt";
import { StepHeading } from "../StepStage/StepHeading";
import { BuyNowButton } from "./BuyNowButton";
import type { DeliveryMode, Values } from "./CheckoutForm.types";
import { deliverTo } from "./deliver-to";
import { WithdrawalSummary } from "./WithdrawalSummary";

interface ReviewStepProps {
  items: CartItem[];
  totals: OrderTotals;
  promoCode: string | undefined;
  values: Partial<Values>;
  mode: DeliveryMode;
  creating: boolean;
  onEdit: (step: number) => void;
}

export function ReviewStep({
  items,
  totals,
  promoCode,
  values,
  mode,
  creating,
  onEdit,
}: ReviewStepProps) {
  const t = useT();
  return (
    <div className="grid gap-6">
      <StepHeading title={t("step.reviewTitle")} lead={t("step.reviewLead")} />
      <ReviewReceipt
        items={items}
        totals={totals}
        method={values.shippingMethod ?? "STANDARD"}
        promoCode={promoCode}
        email={values.email}
        deliverTo={deliverTo(values)}
        pickupPoint={mode === "HOME" ? undefined : DELIVERY_POINT_LABEL[mode]}
        deliveryNote={values.deliveryNote}
        billingAddress={values.billingAddress}
        onEdit={onEdit}
      />
      <WithdrawalSummary />
      <FormRootError />
      <BuyNowButton creating={creating} />
    </div>
  );
}
