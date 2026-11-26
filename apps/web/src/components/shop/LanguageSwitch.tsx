"use client";

import type { Language } from "@shelfwise/shared";

import { setBookLanguage, useBookLanguage } from "@/lib/book-language";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Language; label: string; name: string }[] = [
  { value: "en", label: "EN", name: "English books" },
  { value: "de", label: "DE", name: "German books" },
];

/**
 * EN / DE in the header: the book language for example searches and the home page's
 * first shelf (see lib/book-language). Two toggle buttons, one pressed.
 */
export function LanguageSwitch({ className }: { className?: string }) {
  const current = useBookLanguage();
  return (
    <div
      role="group"
      aria-label="Book language"
      title="Book language: example searches and featured books. Search understands both."
      className={cn(
        "inline-flex h-9 items-center rounded-full bg-surface-sunken p-1 text-xs font-semibold",
        className,
      )}
    >
      {OPTIONS.map(({ value, label, name }) => (
        <button
          key={value}
          type="button"
          aria-pressed={current === value}
          aria-label={name}
          onClick={() => setBookLanguage(value)}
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
