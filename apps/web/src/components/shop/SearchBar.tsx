"use client";

import {
  isbnFromQuery,
  SEARCH_QUERY_MAX_LENGTH,
  type SearchSuggestResponse,
} from "@shelfwise/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useId, useState } from "react";

import { endpoint } from "@/lib/api";
import { searchKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { useDebounced } from "@/lib/use-debounced";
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

const SUGGEST_MIN_LENGTH = 2;
const DEBOUNCE_MS = 200;

interface SearchBarProps {
  variant?: keyof typeof variants;
  defaultValue?: string;
  autoFocus?: boolean;
  className?: string;
}

type Option =
  | { kind: "book"; id: string; label: string; detail: string; href: string }
  | { kind: "author"; id: string; label: string; href: string }
  | { kind: "genre"; id: string; label: string; href: string }
  | { kind: "search"; id: string; label: string; href: string };

function toOptions(q: string, data: SearchSuggestResponse | undefined): Option[] {
  const books: Option[] = (data?.books ?? []).map((b) => ({
    kind: "book",
    id: `book-${b.id}`,
    label: b.title,
    detail: b.authorNames,
    href: routes.book(b.slug),
  }));
  const authors: Option[] = (data?.authors ?? []).map((a) => ({
    kind: "author",
    id: `author-${a.id}`,
    label: a.name,
    href: routes.author(a.slug),
  }));
  const genres: Option[] = (data?.genres ?? []).map((g) => ({
    kind: "genre",
    id: `genre-${g.id}`,
    label: g.name,
    href: routes.genre(g.slug),
  }));
  return [
    ...books,
    ...authors,
    ...genres,
    { kind: "search", id: "search", label: q, href: routes.search(q) },
  ];
}

/**
 * ★ The smart search box. A plain GET form to `/search` (works before JavaScript), plus
 * a debounced suggestions dropdown following the WAI-ARIA combobox pattern: ↑/↓ move,
 * Enter opens the highlighted book, author or genre, Escape closes.
 */
export function SearchBar({
  variant = "compact",
  defaultValue = "",
  autoFocus,
  className,
}: SearchBarProps) {
  const v = variants[variant];
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const q = useDebounced(value.trim(), DEBOUNCE_MS);
  const enabled = open && q.length >= SUGGEST_MIN_LENGTH;
  const { data, isPlaceholderData } = useQuery({
    queryKey: searchKeys.suggestions(q),
    queryFn: ({ signal }) => endpoint("search.suggest", { query: { q }, signal }),
    enabled,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const options = enabled ? toOptions(q, data) : [];
  const expanded = options.length > 1; // more than the bare "Search for …" row
  const activeOption = expanded ? options[active] : undefined;

  const go = (option: Option) => {
    setOpen(false);
    setActive(-1);
    router.push(option.href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
      return;
    }
    if (!expanded) return;
    // An ISBN whose book is suggested: Enter opens it, no results page in between.
    // Only when the list is for exactly what's in the box (not a previous, debounced query).
    const isbn = isbnFromQuery(value);
    const current = !isPlaceholderData && isbn !== null && isbn === isbnFromQuery(q);
    const isbnBook = current && options[0]?.kind === "book" ? options[0] : null;
    if (event.key === "Enter" && !activeOption && isbnBook) {
      event.preventDefault();
      go(isbnBook);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (event.key === "Enter" && activeOption && activeOption.kind !== "search") {
      // A highlighted book, author or genre opens directly; otherwise the form submits normally.
      event.preventDefault();
      go(activeOption);
    }
  };

  return (
    <div className={cn("relative w-full", className)}>
      <Form
        action="/search"
        role="search"
        onSubmit={() => setOpen(false)}
        className={cn(
          "flex w-full items-center gap-2 border border-line-strong bg-surface transition-[border-color,box-shadow] duration-150",
          "focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20",
          v.form,
        )}
      >
        <svg aria-hidden viewBox="0 0 20 20" className={cn("shrink-0 text-ink-muted", v.icon)}>
          <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M13.5 13.5L17 17"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
        <input
          type="search"
          name="q"
          required
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          value={value}
          onChange={(e) => {
            setValue(e.currentTarget.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          // Close after a click on an option has had time to register.
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          autoFocus={autoFocus}
          autoComplete="off"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeOption ? `${listId}-${activeOption.id}` : undefined}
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

      <ul
        id={listId}
        role="listbox"
        aria-label="Suggestions"
        hidden={!expanded}
        className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-96 overflow-y-auto rounded-md border border-line bg-surface py-1.5 text-left shadow-lg"
      >
        {options.map((option, i) => (
          <li
            key={option.id}
            id={`${listId}-${option.id}`}
            role="option"
            aria-selected={i === active}
            // mousedown, not click: runs before the input's blur closes the list.
            onMouseDown={(e) => {
              e.preventDefault();
              go(option);
            }}
            onMouseEnter={() => setActive(i)}
            className={cn(
              "flex cursor-pointer items-baseline gap-2 px-3 py-2 text-sm aria-selected:bg-surface-sunken",
              option.kind === "search" && "mt-1 border-t border-line pt-2.5 text-accent",
            )}
          >
            {option.kind === "book" && (
              <>
                <span className="truncate font-serif text-ink">{option.label}</span>
                <span className="truncate text-xs text-ink-muted">{option.detail}</span>
              </>
            )}
            {(option.kind === "author" || option.kind === "genre") && (
              <>
                <span className="text-xs tracking-wider text-ink-muted uppercase">
                  {option.kind === "author" ? "Author" : "Genre"}
                </span>
                <span className="truncate text-ink">{option.label}</span>
              </>
            )}
            {option.kind === "search" && (
              <span className="truncate">
                Search for “<span className="font-medium">{option.label}</span>”
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
