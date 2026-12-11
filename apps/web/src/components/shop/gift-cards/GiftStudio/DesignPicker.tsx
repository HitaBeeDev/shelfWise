"use client";

import { GIFT_CARD_DESIGNS, type GiftCardDesign } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { DesignOption } from "./DesignOption";
import { Legend } from "./Legend";

interface DesignPickerProps {
  groupName: string;
  design: GiftCardDesign;
  onPick: (design: GiftCardDesign) => void;
}

export function DesignPicker({ groupName, design, onPick }: DesignPickerProps) {
  const t = useT();
  return (
    <fieldset>
      <Legend>{t("giftStudio.designLegend")}</Legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {GIFT_CARD_DESIGNS.map((name) => (
          <DesignOption
            key={name}
            name={name}
            groupName={groupName}
            checked={design === name}
            onPick={onPick}
          />
        ))}
      </div>
    </fieldset>
  );
}
