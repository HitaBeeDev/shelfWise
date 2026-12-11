"use client";

import { useT } from "@/i18n/client/use-t";

export type Resolution = "REFUND" | "REPLACEMENT";

interface ResolutionFieldsetProps {
  name: string;
  resolution: Resolution;
  onChange: (resolution: Resolution) => void;
}

export function ResolutionFieldset({ name, resolution, onChange }: ResolutionFieldsetProps) {
  const t = useT();
  const options = [
    ["REFUND", t("returnForm.refund")],
    ["REPLACEMENT", t("returnForm.replacement")],
  ] as const;
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 font-serif text-xl">{t("returnForm.like")}</legend>
      {options.map(([value, label]) => (
        <label key={value} className="flex items-center gap-3 text-sm">
          <input
            type="radio"
            name={name}
            checked={resolution === value}
            onChange={() => onChange(value)}
            className="accent-accent"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
