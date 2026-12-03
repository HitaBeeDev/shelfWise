"use client";

import {
  isbnFromQuery,
  SEARCH_QUERY_MAX_LENGTH,
  type SearchSuggestResponse,
} from "@shelfwise/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Form from "next/form";
import {
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { SearchEye } from "@/components/shop/search/SearchEye";
import { useLocalizedRouter, useLocalizeHref, useShopPathname, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { endpoint } from "@/lib/api";
import { searchKeys } from "@/lib/query-keys";
import {
  clearRecentSearches,
  readRecentSearches,
  recentSearchesSnapshot,
  subscribeRecentSearches,
} from "@/lib/recent-searches";
import { routes } from "@/lib/routes";
import { useDebounced } from "@/lib/use-debounced";
import { usePageVisible, usePrefersReducedMotion } from "@/lib/use-motion-preferences";
import { cn } from "@/lib/utils";

const variants = {
  hero: {
    // A slim pill: a hairline, a soft lift on focus, and a round button that wakes up
    // (turns cobalt) once there is something to search for.
    form: cn(
      "flex h-14 items-center gap-2 rounded-full border-ink/25 pr-1.5 pl-5",
      "shadow-[0_1px_2px_rgb(var(--shadow-color)/0.06),0_8px_24px_-16px_rgb(var(--shadow-color)/0.25)] hover:border-ink/45",
      "focus-within:border-accent focus-within:shadow-[0_12px_32px_-12px_rgb(var(--shadow-color)/0.25)] focus-within:ring-4 focus-within:ring-accent/10",
    ),
    row: "",
    icon: "size-[1.125rem]",
    input: "text-[1.0625rem]",
    actions: "",
    button: "grid size-11 place-items-center rounded-full",
  },
  editorial: {
    // The home page's search, a graphic block: a 2px black frame on white, a square black
    // button flush at the right edge. Hover lifts it onto a hard black offset shadow;
    // focus makes that shadow vermilion. No rounding, no blur.
    form: cn(
      "flex h-14 items-center gap-3 rounded-none border-2 border-ink bg-surface pr-0 pl-4",
      "transition-[box-shadow,translate] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
      "hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)]",
      "focus-within:-translate-x-1 focus-within:-translate-y-1 focus-within:shadow-[6px_6px_0_var(--color-vermilion)]",
    ),
    row: "",
    icon: "size-5 text-ink",
    input: "text-[1.0625rem] font-medium",
    actions: "self-stretch",
    button: "grid h-full w-14 place-items-center rounded-none hover:bg-vermilion hover:text-ink",
  },
  catalog: {
    // The catalog masthead's search, a quiet block beside the heading: a 1px ink frame on
    // paper, a square ink button with a paper arrow. Focus strengthens the frame to 2px
    // (inside, so nothing moves), draws a vermilion rule out from the left under the box
    // and turns the button lime with an ink arrow (220ms); leaving undoes it.
    form: cn(
      "group/cs relative flex h-12 items-center gap-2.5 rounded-none border-ink bg-surface pr-0 pl-4",
      "transition-[box-shadow] duration-(--motion-standard) ease-page focus-within:shadow-[inset_0_0_0_1px_var(--color-ink)]",
      "after:pointer-events-none after:absolute after:inset-x-[-1px] after:-bottom-[5px] after:h-0.5 after:origin-left after:scale-x-0 after:bg-vermilion",
      "after:transition-transform after:duration-(--motion-fast) after:ease-page focus-within:after:scale-x-100 focus-within:after:duration-(--motion-standard)",
    ),
    row: "",
    icon: "size-[1.125rem] text-ink",
    input: "text-[0.9375rem]",
    actions: "self-stretch",
    button: cn(
      "grid h-full w-12 place-items-center rounded-none bg-ink text-paper hover:bg-lime hover:text-[#171714]",
      "duration-(--motion-standard) ease-page group-focus-within/cs:bg-lime group-focus-within/cs:text-[#171714]",
    ),
  },
  compact: {
    // The header's search: the home page's rectangular language, small. A 2px ink frame,
    // a square black button flush at the right edge with the arrow; focus lifts it onto a
    // small vermilion offset shadow.
    form: cn(
      "flex h-10 items-center rounded-none border-2 border-ink pr-0 pl-3",
      "transition-[box-shadow,translate] duration-(--motion-fast) ease-page",
      "focus-within:-translate-x-0.5 focus-within:-translate-y-0.5 focus-within:shadow-[3px_3px_0_var(--color-vermilion)]",
    ),
    row: "",
    icon: "size-4 text-ink",
    input: "text-sm",
    actions: "self-stretch",
    button: "grid h-full w-10 place-items-center rounded-none hover:bg-vermilion hover:text-ink",
  },
} as const;

const SUGGEST_MIN_LENGTH = 2;
/** How long each rotating placeholder stays: long enough to read, slow enough to ignore. */
const PLACEHOLDER_MS = 4500;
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
  /** Example searches offered first while the box is empty (the home page's). */
  examples?: { q: string; label: string; lang: string }[];
  /** Picking an example: fill the box and hand it here instead of navigating. */
  onExample?: (q: string) => void;
  /**
   * Placeholders that take turns while the box is empty and idle (not focused, tab
   * visible, no reduced motion): a slow crossfade every few seconds, never typed out.
   */
  rotatingPlaceholders?: readonly string[];
  /** Focus the box on mount without opening suggestions (after an example fills it). */
  focusOnMount?: boolean;
  /** The id of a visible hint outside the box (what to type), read with the box. */
  describedBy?: string;
  /**
   * Boxes with the same key share what's typed (the catalog's masthead box and the
   * header's, of which only one is ever visible): a box takes the other's text whenever
   * it isn't the one being typed in.
   */
  syncKey?: string;
}

/** What's typed in each group of synced boxes, while the app is open. */
const drafts = new Map<string, string>();
const draftListeners = new Set<(key: string) => void>();
function writeDraft(key: string | undefined, text: string) {
  if (!key || drafts.get(key) === text) return;
  drafts.set(key, text);
  draftListeners.forEach((listener) => listener(key));
}

type Option =
  | {
      kind: "book";
      id: string;
      label: string;
      detail: string;
      href: string;
      coverId: number | null;
      coverUrl: string | null;
      genreSlug: string;
      genreName: string;
      priceCents: number;
    }
  | { kind: "author"; id: string; label: string; href: string }
  | { kind: "genre"; id: string; label: string; href: string }
  | { kind: "search"; id: string; label: string; href: string }
  | { kind: "recent"; id: string; label: string; href: string }
  | { kind: "popular"; id: string; label: string; href: string }
  | { kind: "example"; id: string; label: string; q: string; lang: string; href: string };

/** The empty box: this browser's recent searches, then everyone's popular ones not among them. */
function toEmptyOptions(
  recent: string[],
  popular: string[],
  examples: NonNullable<SearchBarProps["examples"]>,
): Option[] {
  const seen = new Set(recent.map((q) => q.toLowerCase()));
  // With examples to show, keep the list short: examples, then a few recent searches.
  if (examples.length > 0) {
    return [
      ...examples.map((e, i): Option => ({
        kind: "example",
        id: `example-${i}`,
        label: e.label,
        q: e.q,
        lang: e.lang,
        href: routes.search(e.q),
      })),
      ...recent.slice(0, 3).map((q, i): Option => ({
        kind: "recent",
        id: `recent-${i}`,
        label: q,
        href: routes.search(q),
      })),
    ];
  }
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

const GROUP_TITLES = {
  example: "search.group.example",
  recent: "search.group.recent",
  popular: "search.group.popular",
} as const satisfies Record<string, MessageKey>;

function toOptions(q: string, data: SearchSuggestResponse | undefined): Option[] {
  const books: Option[] = (data?.books ?? []).map((b) => ({
    kind: "book",
    id: `book-${b.id}`,
    label: b.title,
    detail: b.authorNames,
    href: routes.book(b.slug),
    coverId: b.coverId,
    coverUrl: b.coverUrl,
    genreSlug: b.genre.slug,
    genreName: b.genre.name,
    priceCents: b.priceCents,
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
  submitLabel,
  examples = [],
  onExample,
  rotatingPlaceholders,
  focusOnMount,
  describedBy,
  syncKey,
}: SearchBarProps) {
  const v = variants[variant];
  const router = useLocalizedRouter();
  const t = useT();
  const localize = useLocalizeHref();
  const listId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [emptyHint, setEmptyHint] = useState(false);

  const [value, setLocalValue] = useState(defaultValue);
  const setValue = (text: string) => {
    setLocalValue(text);
    writeDraft(syncKey, text);
  };
  // A synced box follows the others' text, except while it's the one in use: typing is
  // never interrupted and focus never moves.
  useEffect(() => {
    if (!syncKey) return;
    const take = (key: string) => {
      if (key !== syncKey || inputRef.current === document.activeElement) return;
      setLocalValue(drafts.get(key) ?? "");
    };
    if (drafts.has(syncKey)) take(syncKey);
    draftListeners.add(take);
    return () => {
      draftListeners.delete(take);
    };
  }, [syncKey]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  // Rotating placeholder: advances only while nobody is using the box.
  const [focused, setFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const reducedMotion = usePrefersReducedMotion();
  const pageVisible = usePageVisible();
  const rotating = (rotatingPlaceholders?.length ?? 0) > 1;
  const idle = rotating && !reducedMotion && pageVisible && !focused && value === "";
  useEffect(() => {
    if (!idle) return;
    const timer = setInterval(() => setPlaceholderIndex((i) => i + 1), PLACEHOLDER_MS);
    return () => clearInterval(timer);
  }, [idle]);

  // Focus once on mount, quietly: the suggestions stay closed until the reader acts.
  const quietFocus = useRef(false);
  useEffect(() => {
    if (!focusOnMount) return;
    quietFocus.current = true;
    inputRef.current?.focus({ preventScroll: true });
  }, [focusOnMount]);
  // Between pressing search and the results arriving: one submission, visible progress.
  // Held as the page it was sent from: arriving anywhere else ends it by itself.
  const pathname = useShopPathname();
  const [submittedFrom, setSubmittedFrom] = useState<string | null>(null);
  const submitting = submittedFrom === pathname;
  useEffect(() => {
    if (!submitting) return;
    const timer = setTimeout(() => setSubmittedFrom(null), SUBMIT_RESET_MS);
    return () => clearTimeout(timer);
  }, [submitting]);

  const q = useDebounced(value.trim(), DEBOUNCE_MS);
  const enabled = open && q.length >= SUGGEST_MIN_LENGTH;
  const { data, isPlaceholderData, isFetching, isError, refetch } = useQuery({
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
    enabled: open && empty && examples.length === 0,
    staleTime: 10 * 60_000,
  });

  const options = empty
    ? open
      ? toEmptyOptions(recent, popular?.queries ?? [], examples)
      : []
    : enabled
      ? toOptions(q, data)
      : [];
  // Typed: more than the bare "Search for …" row. Empty: anything at all.
  const expanded = options.length > (empty ? 0 : 1);
  const activeOption = expanded ? options[active] : undefined;
  // The editorial overlay also speaks while it has nothing to list: looking, or no match.
  const editorial = variant === "editorial";
  const typed = !empty && open && value.trim().length >= SUGGEST_MIN_LENGTH;
  const loading = editorial && typed && !data && isFetching;
  const noMatch =
    editorial &&
    typed &&
    enabled &&
    !isFetching &&
    !isPlaceholderData &&
    data !== undefined &&
    data.books.length + data.authors.length + data.genres.length === 0;
  // The suggestions could not be fetched: say so, offer the full search (Enter) or a retry.
  const failed = editorial && typed && enabled && isError && !isFetching && data === undefined;
  const overlay = editorial && (expanded || loading || noMatch || failed);
  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const go = (option: Option) => {
    setOpen(false);
    setActive(-1);
    // An example on the home page fills the box and previews there; Enter then searches.
    if (option.kind === "example" && onExample) {
      setValue(option.q);
      onExample(option.q);
      return;
    }
    router.push(option.href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      // Close only: a search field would otherwise also clear itself, and that change
      // would open the suggestions straight back up.
      event.preventDefault();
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

  const list = (
    <ul
      id={listId}
      role="listbox"
      aria-label={t("search.suggestions")}
      hidden={!expanded}
      className={cn(
        editorial
          ? "max-h-[min(24rem,52dvh)] overflow-y-auto py-1"
          : variant === "catalog"
            ? [
                // The catalog's suggestions: anchored under the box in its own frame, over
                // the books (the grid never moves). Unmasked downwards with a 6px drop and
                // a fade (280ms); folds back up faster (180ms).
                "absolute inset-x-0 top-full z-40 mt-2 max-h-96 overflow-y-auto border border-ink bg-paper py-1 text-left",
                "transition-[clip-path,opacity,translate,display] transition-discrete ease-page [clip-path:inset(0)]",
                "starting:-translate-y-1.5 starting:opacity-0 starting:[clip-path:inset(0_0_100%_0)]",
                expanded
                  ? "duration-[280ms]"
                  : "-translate-y-1.5 opacity-0 duration-(--motion-fast) [clip-path:inset(0_0_100%_0)]",
              ]
            : [
                "absolute inset-x-0 top-full z-40 mt-1.5 max-h-96 overflow-y-auto rounded-md border border-line bg-surface py-1.5 text-left shadow-lg",
                // The list drops in each time it opens (hidden → shown restarts @starting-style).
                "origin-top transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:-translate-y-1 starting:opacity-0",
                // The home page's search: the same graphic frame as the box, revealed downwards
                // through a mask; it floats over the page, so nothing below it moves.
              ],
      )}
    >
      {options.map((option, i) => [
        (option.kind === "recent" || option.kind === "popular" || option.kind === "example") &&
          options[i - 1]?.kind !== option.kind && (
            <li
              key={`${option.kind}-title`}
              role="presentation"
              className={cn(
                "flex items-center justify-between px-3 pt-2 pb-1 text-xs font-medium text-ink-muted",
                i > 0 && "mt-1 border-t border-line",
              )}
            >
              <span>{t(GROUP_TITLES[option.kind])}</span>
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
                  className="rounded-sm px-1 font-normal hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {t("search.clearRecent")}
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
          style={editorial ? { transitionDelay: `${Math.min(i, 6) * 22 + 60}ms` } : undefined}
          className={cn(
            "flex cursor-pointer items-baseline gap-2 px-3 py-2 text-sm aria-selected:bg-surface-sunken",
            option.kind === "book" && "items-center gap-3 py-1.5",
            editorial && [
              "relative transition-[opacity,translate,background-color] duration-(--motion-fast) ease-page aria-selected:bg-lime aria-selected:delay-0! starting:translate-y-1.5 starting:opacity-0",
              // The keyboard's place in the list: a vermilion bar drawn down the row's edge.
              "before:absolute before:inset-y-0 before:left-0 before:w-1 before:origin-top before:scale-y-0 before:bg-vermilion before:transition-transform before:duration-(--motion-fast) before:ease-page aria-selected:before:scale-y-100",
            ],
            editorial && option.kind === "book" && "gap-3 border-b border-line py-2 last:border-0",
            option.kind === "search" && "mt-1 border-t border-line pt-2.5 text-accent",
          )}
        >
          {option.kind === "book" && (
            <>
              {editorial && (
                <span
                  aria-hidden
                  className="w-5 shrink-0 text-xs font-bold text-ink-muted tabular-nums"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              )}
              {/* The real cover, small: a live preview of the result. */}
              <span className={cn("shrink-0", editorial ? "w-9" : "w-7")}>
                <BookCover
                  title={option.label}
                  authorNames={option.detail}
                  coverId={option.coverId}
                  imageUrl={option.coverUrl}
                  genreSlug={option.genreSlug}
                  coverSize="M"
                  sizes={editorial ? "36px" : "28px"}
                />
              </span>
              <span className="grid min-w-0 flex-1">
                <span
                  className={cn(
                    "truncate font-semibold text-ink",
                    editorial && "text-[0.9375rem] font-black tracking-[-0.01em]",
                  )}
                >
                  {option.label}
                </span>
                <span className="truncate text-xs text-ink-muted">
                  {option.detail}
                  {editorial && (
                    <>
                      <span aria-hidden className="mx-1.5">
                        ·
                      </span>
                      <span className="font-semibold tracking-[0.02em] uppercase">
                        {option.genreName}
                      </span>
                    </>
                  )}
                </span>
              </span>
              {editorial && (
                <span className="shrink-0 text-sm font-bold tabular-nums">
                  {formatCents(option.priceCents)}
                </span>
              )}
            </>
          )}
          {(option.kind === "author" || option.kind === "genre") && (
            <>
              <span className="text-xs tracking-wider text-ink-muted uppercase">
                {option.kind === "author" ? t("search.author") : t("search.genre")}
              </span>
              <span className="truncate text-ink">{option.label}</span>
            </>
          )}
          {option.kind === "search" && (
            <span className="truncate">
              {t("search.searchFor", { q: "\u0000" })
                .split("\u0000")
                .flatMap((part, i) =>
                  i === 0
                    ? [part]
                    : [
                        <span key="q" className="font-medium">
                          {option.label}
                        </span>,
                        part,
                      ],
                )}
            </span>
          )}
          {option.kind === "example" && (
            <>
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="size-3.5 shrink-0 self-center text-ink-muted"
              >
                <circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path
                  d="M13 13l3.5 3.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <span lang={option.lang} className="truncate text-ink">
                {option.label}
              </span>
            </>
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
  );

  return (
    <div className={cn("relative w-full", className)}>
      <Form
        action={localize("/search")}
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
          "w-full border bg-surface",
          "transition-[border-color,box-shadow] duration-[160ms] ease-emphasis",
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
          <div className="relative flex min-w-0 flex-1 items-center">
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
              onFocus={() => {
                setFocused(true);
                if (quietFocus.current) quietFocus.current = false;
                else setOpen(true);
              }}
              // Close after a click on an option has had time to register.
              onBlur={() => {
                setFocused(false);
                setTimeout(() => setOpen(false), 120);
              }}
              onKeyDown={onKeyDown}
              autoFocus={autoFocus}
              autoComplete="off"
              enterKeyHint="search"
              role="combobox"
              aria-expanded={expanded}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeOption ? `${listId}-${activeOption.id}` : undefined}
              aria-label={t("search.label")}
              aria-describedby={describedBy ? `${describedBy} ${hintId}` : hintId}
              aria-invalid={emptyHint || undefined}
              placeholder={
                rotating
                  ? undefined
                  : variant === "catalog"
                    ? t("search.placeholder.catalog")
                    : variant !== "compact"
                      ? t("search.placeholder.hero")
                      : t("search.placeholder.compact")
              }
              className={cn(
                "w-full min-w-0 bg-transparent text-ink placeholder:text-ink-muted focus:outline-none",
                "[&::-webkit-search-cancel-button]:hidden",
                v.input,
              )}
            />
            {rotating && value === "" && (
              <span
                key={placeholderIndex}
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-0 flex items-center truncate text-ink-muted",
                  "transition-[opacity,translate] duration-700 ease-page starting:translate-y-1.5 starting:opacity-0",
                  v.input,
                )}
              >
                {rotatingPlaceholders![placeholderIndex % rotatingPlaceholders!.length]}
              </span>
            )}
          </div>
          {value !== "" && (
            <button
              type="button"
              aria-label={t("search.clear")}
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
          <button
            type="submit"
            aria-disabled={submitting}
            className={cn(
              "relative shrink-0 rounded-sm font-medium",
              "transition-[background-color,color,scale] duration-(--motion-hover) active:scale-[0.94]",
              // Cobalt in every variant: the page's one accent for actions.
              "bg-accent text-accent-ink hover:bg-accent-hover",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              submitting && "cursor-progress",
              v.button,
            )}
          >
            {/* The label keeps its width while the spinner shows, so nothing jumps. */}
            <span className={cn("inline-flex items-center", submitting && "invisible")}>
              {/* Every variant shows the arrow; the words are for screen readers. */}
              <span className="sr-only">{submitLabel ?? t("search.submit")}</span>
              <svg aria-hidden viewBox="0 0 16 16" className="size-[1.125rem]">
                <path
                  d="M3 8h10M9 4l4 4-4 4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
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
                <span className="sr-only">{t("search.searching")}</span>
              </span>
            )}
          </button>
        </div>
      </Form>
      <p
        id={hintId}
        aria-live="polite"
        className={cn(
          "absolute top-full left-0 z-40 mt-1.5 rounded-sm bg-ink px-2.5 py-1.5 text-xs text-paper",
          "transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:-translate-y-1 starting:opacity-0",
          !emptyHint && "sr-only",
        )}
      >
        {emptyHint ? t("search.emptyHint") : ""}
      </p>

      {editorial ? (
        // ★ The home page's search overlay: the box's 2px frame continued below it, with a
        // header (the small eye and "Stay curious.", what you're seeing, a close action),
        // the live list, and a word while it looks, finds nothing or can't reach the shop.
        // Unfolds downwards from the box (mask, 8px drop, fade: 350ms) and folds back up
        // faster (220ms); hidden, it is out of the page and the tab order. Rows rise in
        // 6px, 22ms apart, only when they are new. It floats over the page: the gallery
        // never moves.
        <div
          hidden={!overlay}
          className={cn(
            "absolute inset-x-0 top-full z-40 mt-2 border-2 border-ink bg-surface text-left shadow-[6px_6px_0_var(--color-ink)]",
            "transition-[clip-path,opacity,translate,display] transition-discrete ease-page",
            "[clip-path:inset(0_-8px_-8px_0)] starting:-translate-y-2 starting:opacity-0 starting:[clip-path:inset(0_0_100%_0)]",
            overlay
              ? "duration-(--motion-overlay)"
              : "-translate-y-2 opacity-0 duration-(--motion-overlay-out) [clip-path:inset(0_0_100%_0)]",
          )}
        >
          <div className="flex items-center justify-between gap-3 border-b-2 border-ink py-1.5 pr-1.5 pl-3 text-xs font-bold uppercase">
            <span className="flex min-w-0 items-center gap-2.5">
              <SearchEye looking={!empty} results={isPlaceholderData ? undefined : data} />
              <span className="shrink-0">{t("search.overlay.curious")}</span>
              <span className="truncate font-semibold text-ink-muted normal-case">
                {empty ? t("search.overlay.unexpected") : t("search.overlay.books")}
              </span>
            </span>
            <button
              type="button"
              aria-label={t("search.overlay.close")}
              // Keeps focus in the box: the reader can go on typing.
              onMouseDown={(e) => {
                e.preventDefault();
                close();
              }}
              onClick={close}
              className="group/close flex items-center gap-2 px-1.5 py-1 font-semibold text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
            >
              <kbd className="border border-current px-1 font-sans text-[0.625rem] leading-4">
                Esc
              </kbd>
              <svg
                aria-hidden
                viewBox="0 0 16 16"
                className="size-3.5 transition-[rotate] duration-150 group-hover/close:rotate-90"
              >
                <path
                  d="M3.5 3.5l9 9M12.5 3.5l-9 9"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="square"
                />
              </svg>
            </button>
          </div>
          {loading && (
            <p
              role="status"
              className="flex items-center gap-3 px-3 py-4 text-sm text-ink-muted transition-opacity delay-150 duration-(--motion-hover) ease-page starting:opacity-0"
            >
              <span aria-hidden className="h-0.5 w-6 bg-vermilion" />
              {t("search.overlay.loading")}
            </p>
          )}
          {noMatch && (
            <p
              role="status"
              className="px-3 py-4 font-editorial text-[1.0625rem] leading-snug text-pretty italic"
            >
              {t("search.overlay.empty")}
            </p>
          )}
          {failed && (
            <div role="alert" className="grid gap-2 px-3 py-4 text-sm">
              <p className="font-editorial text-[1.0625rem] leading-snug text-pretty italic">
                {t("search.overlay.error")}
              </p>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void refetch()}
                className="justify-self-start text-xs font-bold uppercase underline decoration-vermilion decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
              >
                {t("search.overlay.retry")}
              </button>
            </div>
          )}
          {list}
        </div>
      ) : (
        list
      )}
    </div>
  );
}
