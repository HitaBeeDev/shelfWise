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
        "inline-flex items-center rounded-full border border-line-strong p-0.5 text-xs font-semibold",
        className,
      )}
    >
      {/* Visible, so "DE" doesn't read as a German interface: it picks the books. */}
      <span aria-hidden className="hidden pr-1 pl-2 font-medium text-ink-muted lg:inline">
        Books
      </span>
      {OPTIONS.map(({ value, label, name }) => (
        <button
          key={value}
          type="button"
          aria-pressed={current === value}
          aria-label={name}
          onClick={() => setBookLanguage(value)}
          className={cn(
            "rounded-full px-2.5 py-1 tracking-wider transition-colors duration-(--motion-press)",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
            current === value ? "bg-ink text-paper" : "text-ink-muted hover:text-ink",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
