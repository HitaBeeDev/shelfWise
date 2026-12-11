"use client";

import {
  DEFECT_CLAIM_DAYS,
  NO_SHIP_BACK,
  RETURN_REASONS,
  type ReturnReason,
  WITHDRAWAL_DAYS,
} from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

interface ReturnReasonFieldsetProps {
  name: string;
  reason: ReturnReason;
  onChange: (reason: ReturnReason) => void;
}

export function ReturnReasonFieldset({ name, reason, onChange }: ReturnReasonFieldsetProps) {
  const t = useT();
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 font-serif text-xl">{t("returnForm.what")}</legend>
      {RETURN_REASONS.map((r) => (
        <label key={r} className="flex items-center gap-3 text-sm">
          <input
            type="radio"
            name={name}
            checked={reason === r}
            onChange={() => onChange(r)}
            className="accent-accent"
          />
          {t(`returnReason.${r}`)}
        </label>
      ))}
      <p className="text-xs text-ink-muted">
        {t("returnForm.terms", { withdrawal: WITHDRAWAL_DAYS, defect: DEFECT_CLAIM_DAYS })}
        {NO_SHIP_BACK.includes(reason) && t("returnForm.noShipBack")}
      </p>
    </fieldset>
  );
}
