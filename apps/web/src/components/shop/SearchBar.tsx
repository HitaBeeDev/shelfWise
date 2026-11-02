import { SEARCH_QUERY_MAX_LENGTH } from "@shelfwise/shared";
import Form from "next/form";

import { cn } from "@/lib/utils";

const variants = {
  hero: {
    form: "h-16 rounded-lg pl-5 pr-2 shadow-md",
    icon: "size-5",
    input: "text-lg",
    button: "h-12 px-6 text-base",
  },
  compact: {
    form: "h-10 rounded-md pl-3 pr-1",
    icon: "size-4",
    input: "text-sm",
    button: "h-8 px-3 text-sm",
  },
} as const;

interface SearchBarProps {
  variant?: keyof typeof variants;
  defaultValue?: string;
  autoFocus?: boolean;
  className?: string;
}

/**
 * The smart search box. A plain GET form to `/search` (next/form adds client-side
 * navigation), so it works before JavaScript loads. Instant suggestions come in 4.2.
 */
export function SearchBar({
  variant = "compact",
  defaultValue,
  autoFocus,
  className,
}: SearchBarProps) {
  const v = variants[variant];
  return (
    <Form
      action="/search"
      role="search"
      className={cn(
        "flex w-full items-center gap-2 border border-line-strong bg-surface transition-[border-color,box-shadow] duration-150",
        "focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20",
        v.form,
        className,
      )}
    >
      <svg aria-hidden viewBox="0 0 20 20" className={cn("shrink-0 text-ink-muted", v.icon)}>
        <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        name="q"
        required
        maxLength={SEARCH_QUERY_MAX_LENGTH}
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        aria-label="Describe the book you're looking for"
        placeholder={
          variant === "hero" ? "Describe the book you want…" : "Search books, authors, moods…"
        }
        className={cn(
          "min-w-0 flex-1 bg-transparent text-ink placeholder:text-ink-muted/80 focus:outline-none",
          "[&::-webkit-search-cancel-button]:hidden",
          v.input,
        )}
      />
      <button
        type="submit"
        className={cn(
          "shrink-0 rounded-sm bg-accent font-medium text-accent-ink transition-colors hover:bg-accent-hover",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          v.button,
        )}
      >
        Search
      </button>
    </Form>
  );
}
