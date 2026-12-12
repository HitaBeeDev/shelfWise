"use client";

import { useT } from "@/i18n/client/use-t";

export function OrderSearchField({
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
    <label htmlFor={id} className="relative flex min-w-[14rem] flex-1 items-center">
      <span className="sr-only">{t("orderList.search")}</span>
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="pointer-events-none absolute left-0 size-4 text-ink-muted"
      >
        <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M10.5 10.5l3 3" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <input
        id={id}
        type="search"
        value={value}
        placeholder={t("orderList.searchPlaceholder")}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full bg-transparent pl-6 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-none pointer-coarse:text-base"
      />
    </label>
  );
}
