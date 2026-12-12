"use client";

import { useT } from "@/i18n/client/use-t";

export function AuthorSearchField({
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
    <label htmlFor={id} className="relative block">
      <span className="sr-only">{t("circle.findLabel")}</span>
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
      >
        <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M10.5 10.5l3 3" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("circle.find")}
        autoComplete="off"
        className="h-11 w-full border border-ink bg-transparent pr-3 pl-10 text-sm text-ink transition-[box-shadow] duration-(--motion-fast) placeholder:text-ink-muted focus-visible:shadow-[inset_0_0_0_1px_var(--ink)] focus-visible:outline-none pointer-coarse:text-base"
      />
    </label>
  );
}
