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
  const index = OPTIONS.findIndex((o) => o.value === current);
  return (
    <div
      role="group"
      aria-label={t("lang.group")}
      className={cn(
        "relative inline-grid h-8 grid-cols-2 border-2 border-current text-xs font-bold",
        className,
      )}
    >
      {/* The block that marks the current language slides between the two halves. */}
      <span
        aria-hidden
        style={{ translate: `${index * 100}% 0` }}
        className="absolute inset-y-0 left-0 w-1/2 bg-current transition-[translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      />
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
            "relative z-10 w-10 tracking-wider transition-colors duration-300",
            "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring",
            // Text on the sliding block takes the page colour; the other stays ink.
            current === value ? "text-paper" : "text-current hover:opacity-70",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
