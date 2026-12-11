"use client";

import type { GiftCardDesign } from "@shelfwise/shared";

import { AmountPicker } from "./AmountPicker";
import { DesignPicker } from "./DesignPicker";

interface OpeningStepProps {
  uid: string;
  amountInputId: string;
  design: GiftCardDesign;
  amountCents: number;
  custom: string;
  amountError: string | undefined;
  onDesign: (design: GiftCardDesign) => void;
  onPreset: (cents: number) => void;
  onCustom: (euros: string) => void;
}

export function OpeningStep(props: OpeningStepProps) {
  return (
    <div className="grid gap-[clamp(1.25rem,3.5dvh,1.75rem)]">
      <DesignPicker
        groupName={`${props.uid}-design`}
        design={props.design}
        onPick={props.onDesign}
      />
      <AmountPicker
        uid={props.uid}
        inputId={props.amountInputId}
        amountCents={props.amountCents}
        custom={props.custom}
        error={props.amountError}
        onPreset={props.onPreset}
        onCustom={props.onCustom}
      />
    </div>
  );
}
