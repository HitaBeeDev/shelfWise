"use client";

import { useT } from "@/i18n/client/use-t";

import { DATE_FIELD } from "../archive.constants";

/** Native date fields, for their keyboard handling and pickers. */
export function DateRangePanel({
  id,
  from,
  to,
  onChange,
  onApply,
}: {
  id: string;
  from: string | undefined;
  to: string | undefined;
  onChange: (from: string | undefined, to: string | undefined) => void;
  onApply: () => void;
}) {
  const t = useT();
  return (
    <div
      id={`${id}-panel`}
      role="group"
      aria-label={t("archive.dateRange")}
      className="absolute top-full right-0 z-20 mt-1 grid w-64 [animation:wl-in_200ms_cubic-bezier(0.22,1,0.36,1)] gap-3 border border-ink bg-paper p-4 shadow-[0_12px_28px_-16px_rgb(23_23_20/0.45)] motion-reduce:[animation:none] sm:right-auto sm:left-0"
    >
      <label className="grid gap-1 text-xs font-medium" htmlFor={`${id}-from`}>
        {t("orderList.from")}
        <input
          id={`${id}-from`}
          type="date"
          value={from ?? ""}
          max={to}
          onChange={(e) => onChange(e.target.value || undefined, to)}
          className={DATE_FIELD}
        />
      </label>
      <label className="grid gap-1 text-xs font-medium" htmlFor={`${id}-to`}>
        {t("orderList.to")}
        <input
          id={`${id}-to`}
          type="date"
          value={to ?? ""}
          min={from}
          onChange={(e) => onChange(from, e.target.value || undefined)}
          className={DATE_FIELD}
        />
      </label>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={!from && !to}
          onClick={() => onChange(undefined, undefined)}
          className="text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline disabled:opacity-40"
        >
          {t("archive.clearDates")}
        </button>
        <button
          type="button"
          onClick={onApply}
          className="h-8 bg-ink px-3 text-xs font-semibold tracking-[0.06em] text-paper uppercase"
        >
          {t("archive.apply")}
        </button>
      </div>
    </div>
  );
}
