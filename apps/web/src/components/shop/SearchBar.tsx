"use client";

import {
  isbnFromQuery,
  SEARCH_QUERY_MAX_LENGTH,
  type SearchSuggestResponse,
} from "@shelfwise/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Form from "next/form";
import { usePathname, useRouter } from "next/navigation";
import {
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { endpoint } from "@/lib/api";
import { useBookLanguage } from "@/lib/book-language";
import { searchKeys } from "@/lib/query-keys";
import {
  clearRecentSearches,
  readRecentSearches,
  recentSearchesSnapshot,
  subscribeRecentSearches,
} from "@/lib/recent-searches";
import { routes } from "@/lib/routes";
import { useDebounced } from "@/lib/use-debounced";
import { cn } from "@/lib/utils";

const variants = {
  // Two rows: the words get the full width, the hint and button sit underneath.
  hero: {
    form: "grid gap-1 rounded-xl p-2 shadow-sm focus-within:shadow-md",
    row: "h-12 pl-3 pr-1",
    icon: "size-5",
    input: "text-lg",
    actions: "pl-3",
    button: "h-11 rounded-md px-6 text-base",
  },
  compact: {
    form: "flex h-10 items-center rounded-md pl-3 pr-1",
    row: "",
    icon: "size-4",
    input: "text-sm",
    actions: "",
    button: "h-8 px-3 text-sm",
  },
} as const;

const SUGGEST_MIN_LENGTH = 2;
/** If a search never lands (offline, stopped), the button frees itself after this. */
const SUBMIT_RESET_MS = 6000;
const DEBOUNCE_MS = 200;

interface SearchBarProps {
  variant?: keyof typeof variants;
  defaultValue?: string;
  autoFocus?: boolean;
  className?: string;
  /** The button's words; "Search" by default. */
  submitLabel?: string;
}

type Option =
  | { kind: "book"; id: string; label: string; detail: string; href: string }
  | { kind: "author"; id: string; label: string; href: string }
  | { kind: "genre"; id: string; label: string; href: string }
  | { kind: "search"; id: string; label: string; href: string }
  | { kind: "recent"; id: string; label: string; href: string }
  | { kind: "popular"; id: string; label: string; href: string };

/** The empty box: this browser's recent searches, then everyone's popular ones not among them. */
function toEmptyOptions(recent: string[], popular: string[]): Option[] {
  const seen = new Set(recent.map((q) => q.toLowerCase()));
  return [
    ...recent.map((q, i): Option => ({
      kind: "recent",
      id: `recent-${i}`,
      label: q,
      href: routes.search(q),
    })),
    ...popular
      .filter((q) => !seen.has(q.toLowerCase()))
      .map((q, i): Option => ({
        kind: "popular",
        id: `popular-${i}`,
        label: q,
        href: routes.search(q),
      })),
  ];
}

/** The hero's placeholder follows the header's EN / DE book language. */
const HERO_PLACEHOLDER = {
  en: "A cozy mystery set in winter under €15…",
  de: "Ein spannender Krimi unter 12 Euro…",
} as const;

const GROUP_TITLES = { recent: "Recent searches", popular: "Popular searches" } as const;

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
 * Enter opens the highlighted book, author or genre, Escape closes. Empty, it offers this
 * browser's recent searches (with "Clear") and the shop's popular ones instead.
 */
export function SearchBar({
  variant = "compact",
  defaultValue = "",
  autoFocus,
  className,
  submitLabel = "Search",
}: SearchBarProps) {
  const v = variants[variant];
  const language = useBookLanguage();
  const router = useRouter();
  const listId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [emptyHint, setEmptyHint] = useState(false);
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Between pressing search and the results arriving: one submission, visible progress.
  // Held as the page it was sent from: arriving anywhere else ends it by itself.
  const pathname = usePathname();
  const [submittedFrom, setSubmittedFrom] = useState<string | null>(null);
  const submitting = submittedFrom === pathname;
  useEffect(() => {
    if (!submitting) return;
    const timer = setTimeout(() => setSubmittedFrom(null), SUBMIT_RESET_MS);
    return () => clearTimeout(timer);
  }, [submitting]);

  const q = useDebounced(value.trim(), DEBOUNCE_MS);
  const enabled = open && q.length >= SUGGEST_MIN_LENGTH;
  const { data, isPlaceholderData } = useQuery({
    queryKey: searchKeys.suggestions(q),
    queryFn: ({ signal }) => endpoint("search.suggest", { query: { q }, signal }),
    enabled,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const empty = value.trim() === "";
  const recentRaw = useSyncExternalStore(subscribeRecentSearches, recentSearchesSnapshot, () => "");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- re-read only when storage changed
  const recent = useMemo(() => readRecentSearches(), [recentRaw]);
  const { data: popular } = useQuery({
    queryKey: searchKeys.popular(),
    queryFn: ({ signal }) => endpoint("search.popular", { signal }),
    enabled: open && empty,
    staleTime: 10 * 60_000,
  });

  const options = empty
    ? open
      ? toEmptyOptions(recent, popular?.queries ?? [])
      : []
    : enabled
      ? toOptions(q, data)
      : [];
  // Typed: more than the bare "Search for …" row. Empty: anything at all.
  const expanded = options.length > (empty ? 0 : 1);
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
        aria-busy={submitting}
        noValidate
        onSubmit={(e) => {
          if (submitting) {
            e.preventDefault();
            return;
          }
          // Nothing typed: no request, a word of guidance instead.
          if (value.trim() === "") {
            e.preventDefault();
            setEmptyHint(true);
            inputRef.current?.focus();
            return;
          }
          setOpen(false);
          setSubmittedFrom(pathname);
        }}
        className={cn(
          "w-full border border-line-strong bg-surface",
          "transition-[border-color,box-shadow] duration-(--motion-hover) ease-emphasis",
          "focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 hover:border-ink/40 focus-within:hover:border-ring",
          v.form,
        )}
      >
        {/* The box itself: the whole width for the words, never shared with the button. */}
        <div className={cn("flex min-w-0 flex-1 items-center gap-2", v.row)}>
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
            ref={inputRef}
            type="search"
            name="q"
            maxLength={SEARCH_QUERY_MAX_LENGTH}
            value={value}
            onChange={(e) => {
              setValue(e.currentTarget.value);
              setEmptyHint(false);
              setOpen(true);
              setActive(-1);
            }}
            onFocus={() => setOpen(true)}
            // Close after a click on an option has had time to register.
            onBlur={() => setTimeout(() => setOpen(false), 120)}
            onKeyDown={onKeyDown}
            autoFocus={autoFocus}
            autoComplete="off"
            enterKeyHint="search"
            role="combobox"
            aria-expanded={expanded}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeOption ? `${listId}-${activeOption.id}` : undefined}
            aria-label="Describe the book you're looking for"
            aria-describedby={hintId}
            aria-invalid={emptyHint || undefined}
            placeholder={
              variant === "hero" ? HERO_PLACEHOLDER[language] : "Search books, authors, moods…"
            }
            className={cn(
              "min-w-0 flex-1 bg-transparent text-ink placeholder:text-ink-muted focus:outline-none",
              "[&::-webkit-search-cancel-button]:hidden",
              v.input,
            )}
          />
          {value !== "" && (
            <button
              type="button"
              aria-label="Clear search"
              // Clears the words only: suggestions close, focus stays in the box.
              onClick={() => {
                setValue("");
                setActive(-1);
                inputRef.current?.focus();
              }}
              className="grid size-8 shrink-0 place-items-center rounded-full text-ink-muted transition-colors duration-(--motion-press) hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
            >
              <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
                <path
                  d="M4 4l8 8M12 4l-8 8"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>

        <div className={cn("flex shrink-0 items-center justify-between gap-3", v.actions)}>
          {variant === "hero" && (
            <p
              id={hintId}
              aria-live="polite"
              className={cn("text-sm", emptyHint ? "font-medium text-danger" : "text-ink-muted")}
            >
              {emptyHint
                ? "Type a few words first: a title, an author or a mood."
                : "Describe it naturally, like you would to a bookseller."}
            </p>
          )}
          <button
            type="submit"
            aria-disabled={submitting}
            className={cn(
              "relative shrink-0 rounded-sm bg-accent font-medium text-accent-ink hover:bg-accent-hover",
              "transition-[background-color,scale] duration-(--motion-press) active:scale-[0.97]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              submitting && "cursor-progress",
              v.button,
            )}
          >
            {/* The label keeps its width while the spinner shows, so nothing jumps. */}
            <span className={cn(submitting && "invisible")}>{submitLabel}</span>
            {submitting && (
              <span className="absolute inset-0 grid place-items-center">
                <svg
                  aria-hidden
                  viewBox="0 0 20 20"
                  className="size-4 animate-spin motion-reduce:animate-none"
                >
                  <circle
                    cx="10"
                    cy="10"
                    r="7"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.3"
                    strokeWidth="2.2"
                  />
                  <path
                    d="M10 3a7 7 0 0 1 7 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="sr-only">Searching…</span>
              </span>
            )}
          </button>
        </div>
      </Form>
      {variant === "compact" && (
        <p
          id={hintId}
          aria-live="polite"
          className={cn(
            "absolute top-full left-0 z-40 mt-1.5 rounded-sm bg-ink px-2.5 py-1.5 text-xs text-paper",
            !emptyHint && "sr-only",
          )}
        >
          {emptyHint ? "Type a few words first." : ""}
        </p>
      )}

      <ul
        id={listId}
        role="listbox"
        aria-label="Suggestions"
        hidden={!expanded}
        className={cn(
          "absolute inset-x-0 top-full z-40 mt-1.5 max-h-96 overflow-y-auto rounded-md border border-line bg-surface py-1.5 text-left shadow-lg",
          // The list drops in each time it opens (hidden → shown restarts @starting-style).
          "origin-top transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:-translate-y-1 starting:opacity-0",
        )}
      >
        {options.map((option, i) => [
          (option.kind === "recent" || option.kind === "popular") &&
            options[i - 1]?.kind !== option.kind && (
              <li
                key={`${option.kind}-title`}
                role="presentation"
                className={cn(
                  "flex items-center justify-between px-3 pt-2 pb-1 text-xs tracking-wider text-ink-muted uppercase",
                  i > 0 && "mt-1 border-t border-line",
                )}
              >
                <span>{GROUP_TITLES[option.kind]}</span>
                {option.kind === "recent" && (
                  <button
                    type="button"
                    // mousedown + preventDefault: keeps focus in the box, so the list stays open.
                    onMouseDown={(e) => {
                      e.preventDefault();
                      clearRecentSearches();
                      setActive(-1);
                    }}
                    onClick={() => clearRecentSearches()}
                    className="rounded-sm px-1 tracking-normal normal-case hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    Clear
                  </button>
                )}
              </li>
            ),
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
            {(option.kind === "recent" || option.kind === "popular") && (
              <>
                <svg
                  aria-hidden
                  viewBox="0 0 20 20"
                  className="size-3.5 shrink-0 self-center text-ink-muted"
                >
                  {option.kind === "recent" ? (
                    <>
                      <circle
                        cx="10"
                        cy="10"
                        r="7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                      <path
                        d="M10 6v4l2.5 2"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </>
                  ) : (
                    <path
                      d="M3 14l5-5 3 3 6-6M12 6h5v5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
                <span className="truncate text-ink">{option.label}</span>
              </>
            )}
          </li>,
        ])}
      </ul>
    </div>
  );
}
