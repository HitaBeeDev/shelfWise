"use client";

import { usePathname, useRouter } from "next/navigation";

import { useLang, useT } from "@/i18n/client";
import { type Locale, switchLocaleHref } from "@/i18n/config";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Locale; label: string }[] = [
  { value: "en", label: "EN" },
  { value: "de", label: "DE" },
];

/**
 * EN / DE in the header: the same page in the other language (/books ↔ /de/books),
 * query string kept. The whole shop follows: interface text, example searches and the
 * language of the first shelves.
 */
export function LanguageSwitch({ className }: { className?: string }) {
  const current = useLang();
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  return (
    <div
      role="group"
      aria-label={t("lang.group")}
      className={cn(
        "inline-flex h-9 items-center rounded-full bg-surface-sunken p-1 text-xs font-semibold",
        className,
      )}
    >
      {OPTIONS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-pressed={current === value}
          aria-label={t(value === "en" ? "lang.en" : "lang.de")}
          onClick={() => {
            if (value === current) return;
            router.push(switchLocaleHref(pathname, window.location.search, value), {
              scroll: false,
            });
          }}
          className={cn(
            "h-7 rounded-full px-3 tracking-wider transition-[background-color,color,box-shadow] duration-150",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
            current === value ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
