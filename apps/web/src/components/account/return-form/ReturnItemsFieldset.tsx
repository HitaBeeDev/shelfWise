"use client";

import type { Order } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

interface ReturnItemsFieldsetProps {
  items: Order["items"];
  quantities: Record<string, number>;
  onChange: (quantities: Record<string, number>) => void;
}

export function ReturnItemsFieldset({ items, quantities, onChange }: ReturnItemsFieldsetProps) {
  const t = useT();
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2 font-serif text-xl">{t("returnForm.which")}</legend>
      {items.map((item) => (
        <label
          key={item.id}
          className="flex items-center justify-between gap-4 rounded-sm border border-line bg-surface p-3 text-sm"
        >
          <span>
            <span className="block font-medium">{item.title}</span>
            <span className="text-xs text-ink-muted">
              {t("returnForm.bought", {
                format: t(`format.${item.format}.label`),
                count: item.quantity,
              })}
            </span>
          </span>
          <select
            aria-label={t("returnForm.howMany", { title: item.title })}
            value={quantities[item.id] ?? 0}
            onChange={(e) => onChange({ ...quantities, [item.id]: Number(e.target.value) })}
            className="h-9 rounded-sm border border-line-strong bg-surface px-2 pointer-coarse:text-base"
          >
            {Array.from({ length: item.quantity + 1 }, (_, n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      ))}
    </fieldset>
  );
}
