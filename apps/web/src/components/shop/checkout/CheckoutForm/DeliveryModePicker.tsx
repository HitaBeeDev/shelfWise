"use client";

import { useT } from "@/i18n/client/use-t";

import { choiceRow } from "../checkout-styles";
import { DELIVERY_MODES } from "./checkout-form.constants";
import type { DeliveryMode } from "./CheckoutForm.types";

interface DeliveryModePickerProps {
  mode: DeliveryMode;
  onChange: (mode: DeliveryMode) => void;
}

export function DeliveryModePicker({ mode, onChange }: DeliveryModePickerProps) {
  const t = useT();
  return (
    <fieldset className="grid gap-2 sm:grid-cols-3">
      <legend className="mb-2 text-sm text-ink">{t("form.deliverTo")}</legend>
      {DELIVERY_MODES.map((m) => (
        <label key={m} className={choiceRow}>
          <input
            type="radio"
            name="delivery-mode"
            value={m}
            checked={mode === m}
            onChange={() => onChange(m)}
          />
          <span className="grid gap-0.5">
            <span className="text-sm font-medium text-ink">{t(`mode.${m}`)}</span>
            <span className="text-xs text-ink-muted">{t(`mode.${m}.hint`)}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
