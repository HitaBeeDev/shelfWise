"use client";

import { useId } from "react";

import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";

import { APPLY_BUTTON_CLASSES, CODE_FIELD_CLASSES } from "./CodesPanel.constants";

interface CodeEntryProps {
  label: string;
  value: string;
  placeholder: string;
  error?: string | null;
  note?: string;
  onChange: (value: string) => void;
  onApply: () => void;
}

/** Enter in the field applies the code: the panel sits outside the checkout <form>. */
export function CodeEntry({
  label,
  value,
  placeholder,
  error,
  note,
  onChange,
  onApply,
}: CodeEntryProps) {
  const t = useT();
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            onApply();
          }}
          placeholder={placeholder}
          autoComplete="off"
          aria-invalid={error === undefined ? undefined : Boolean(error)}
          className={CODE_FIELD_CLASSES}
        />
        <button
          type="button"
          disabled={!value.trim()}
          onClick={onApply}
          className={APPLY_BUTTON_CLASSES}
        >
          {t("codes.apply")}
        </button>
      </div>
      {note && <p className="text-xs">{note}</p>}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
