"use client";

import { useId } from "react";

import { useT } from "@/i18n/client/use-t";

export function ShelfSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useT();
  const id = useId();
  return (
    <label htmlFor={id} className="relative flex items-center">
      <span className="sr-only">{t("shelfView.search")}</span>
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
        placeholder={t("shelfView.searchPlaceholder")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-56 border-b border-ink/25 bg-transparent pl-6 text-sm text-ink transition-[border-color] duration-(--motion-fast) placeholder:text-ink-muted/80 hover:border-ink focus-visible:border-ink focus-visible:outline-none pointer-coarse:text-base"
      />
    </label>
  );
}
