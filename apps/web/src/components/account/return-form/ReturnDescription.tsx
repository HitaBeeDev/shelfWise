"use client";

import { Textarea } from "@/components/ui/Textarea";
import { useT } from "@/i18n/client/use-t";

export function ReturnDescription({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useT();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-serif text-xl">
        {t("returnForm.more")}{" "}
        <span className="text-sm text-ink-muted">{t("returnForm.optional")}</span>
      </label>
      <Textarea
        id={id}
        rows={4}
        maxLength={1000}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
