"use client";

import type { GiftCardDesign } from "@shelfwise/shared";

import { DeliveryStep } from "./DeliveryStep";
import { OpeningStep } from "./OpeningStep";
import { RecipientFields } from "./RecipientFields";
import type { useAmountChoice } from "./use-amount-choice";
import type { useGiftStudio } from "./use-gift-studio";

interface StageControlsProps {
  uid: string;
  studio: ReturnType<typeof useGiftStudio>;
  amount: ReturnType<typeof useAmountChoice>;
  onDesign: (design: GiftCardDesign) => void;
}

export function StageControls({ uid, studio, amount, onDesign }: StageControlsProps) {
  const { details, errors, stage } = studio;
  return (
    <div className="st-ctrl min-w-0" data-st-rise="">
      {stage === 1 && (
        <OpeningStep
          uid={uid}
          amountInputId={studio.fieldId("amountCents")}
          design={details.design}
          amountCents={details.amountCents}
          custom={amount.custom}
          amountError={errors.amountCents}
          onDesign={onDesign}
          onPreset={amount.onPreset}
          onCustom={amount.onCustom}
        />
      )}
      {stage === 2 && (
        <RecipientFields
          details={details}
          errors={errors}
          fieldId={studio.fieldId}
          onChange={studio.set}
        />
      )}
      {stage === 3 && <DeliveryStep uid={uid} studio={studio} />}
    </div>
  );
}
