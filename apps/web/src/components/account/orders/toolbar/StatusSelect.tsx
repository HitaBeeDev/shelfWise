"use client";

import { useT } from "@/i18n/client/use-t";
import type { OrderFilters } from "@/lib/order-filters/order-filters.types";

import { STATUSES } from "../archive.constants";
import { Chevron } from "../Chevron";

export function StatusSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: OrderFilters["status"];
  onChange: (status: OrderFilters["status"]) => void;
}) {
  const t = useT();
  return (
    <label htmlFor={id} className="relative flex items-center">
      <span className="sr-only">{t("orderList.status")}</span>
      <select
        id={id}
        value={value ?? ""}
        onChange={(e) => onChange((e.target.value || undefined) as OrderFilters["status"])}
        className="h-9 appearance-none border border-ink/30 bg-transparent pr-8 pl-3 text-sm text-ink hover:border-ink focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink pointer-coarse:text-base"
      >
        <option value="">{t("archive.anyStatus")}</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {t(`orderStatus.${s}`)}
          </option>
        ))}
      </select>
      <Chevron className="pointer-events-none absolute right-2.5 size-3.5" />
    </label>
  );
}
