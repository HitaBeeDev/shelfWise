"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { use, useEffect, useId, useState } from "react";

import { Link, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { searchKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { useCircle, useWriter } from "./use-circle";
import { FollowToggle, PhotoCredit, Portrait, ViewAuthor, WriterMeta } from "./WriterParts";
import type { WriterCard } from "./writers";

/** Characters before a search is asked (the API's minimum). */
const MIN = 2;
/** Typing pause before asking. */
const DEBOUNCE_MS = 220;

/**
 * ★ Finding writers: "Find an author…" over the shop's own author search (database,
 * cached; no outside service), and, before anything is typed, a few of the writers with
 * the most books in the shop, turned daily and labelled as exactly that. Each writer is
 * an editorial row on a thin rule: the portrait or initials, the name in the italic
 * serif, their genres and how many books are here, Follow, and the way to their page.
 *
 * Typing keeps the field and its focus steady: the rows on screen dim while the next
 * answer comes (100ms) and the new ones rise in (220ms).
 */
export function Discovery({
  starters,
  title,
  columns = 1,
}: {
  starters: Promise<WriterCard[] | null>;
  title: string;
  /** Two columns of rows on wide screens (below a populated circle). */
  columns?: 1 | 2;
}) {
  const t = useT();
  const id = useId();
  const [value, setValue] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQ(value.trim().replace(/\s+/g, " ")), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);

  const searching = q.length >= MIN;
  const search = useQuery({
    queryKey: searchKeys.suggestions(q),
    queryFn: ({ signal }) => endpoint("search.suggest", { query: { q }, signal }),
    enabled: searching,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  return (
    <section aria-labelledby={`${id}-title`} className="grid content-start gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2
          id={`${id}-title`}
          className="text-[0.6875rem] font-semibold tracking-[0.1em] uppercase"
        >
          {title}
        </h2>
      </div>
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
          onChange={(e) => setValue(e.target.value)}
          placeholder={t("circle.find")}
          autoComplete="off"
          className="h-11 w-full border border-ink bg-transparent pr-3 pl-10 text-sm text-ink transition-[box-shadow] duration-(--motion-fast) placeholder:text-ink-muted focus-visible:shadow-[inset_0_0_0_1px_var(--ink)] focus-visible:outline-none"
        />
      </label>

      <div aria-live="polite" aria-busy={searching && search.isFetching ? true : undefined}>
        {searching ? (
          <Results
            q={q}
            authors={search.data?.authors ?? null}
            failed={search.isError}
            dim={search.isFetching && search.isPlaceholderData}
            onRetry={() => void search.refetch()}
            columns={columns}
          />
        ) : (
          <Starters starters={starters} columns={columns} />
        )}
      </div>
    </section>
  );
}

function Starters({
  starters,
  columns,
}: {
  starters: Promise<WriterCard[] | null>;
  columns: 1 | 2;
}) {
  const t = useT();
  const writers = use(starters);
  if (!writers || writers.length === 0) {
    return (
      <p className="py-3 text-sm text-ink-muted">
        {t("circle.startersFailed")}{" "}
        <Link href={routes.books()} className="font-medium text-ink underline underline-offset-4">
          {t("circle.browse")}
        </Link>
      </p>
    );
  }
  return (
    <div className="grid gap-2">
      <p className="text-xs text-ink-muted">{t("circle.starters")}</p>
      <Rows columns={columns}>
        {writers.map((w, i) => (
          <WriterRow key={w.slug} slug={w.slug} name={w.name} initial={w} index={i} />
        ))}
      </Rows>
      <BrowseLink />
    </div>
  );
}

function Results({
  q,
  authors,
  failed,
  dim,
  onRetry,
  columns,
}: {
  q: string;
  authors: { slug: string; name: string }[] | null;
  failed: boolean;
  dim: boolean;
  onRetry: () => void;
  columns: 1 | 2;
}) {
  const t = useT();
  if (failed && !authors) {
    return (
      <p className="py-3 text-sm text-ink-muted">
        {t("circle.searchFailed")}{" "}
        <button
          type="button"
          onClick={onRetry}
          className="font-medium text-ink underline underline-offset-4"
        >
          {t("edition.retry")}
        </button>
      </p>
    );
  }
  if (!authors) return <RowsSkeleton />;
  return (
    // A new set of rows per answer, so it rises in; the field above never moves.
    <div
      key={`${q}:${authors.map((a) => a.slug).join(",")}`}
      data-wl-in=""
      className={cn("grid gap-2 transition-opacity duration-100", dim && "opacity-50")}
    >
      <p className="text-xs text-ink-muted">
        {authors.length === 0
          ? t("circle.noResults")
          : t(authors.length === 1 ? "circle.results.one" : "circle.results.other", {
              count: authors.length,
              q,
            })}
      </p>
      {authors.length > 0 && (
        <Rows columns={columns}>
          {authors.map((a, i) => (
            <WriterRow key={a.slug} slug={a.slug} name={a.name} index={i} />
          ))}
        </Rows>
      )}
      <Link
        href={routes.search(q)}
        className="group/s inline-flex items-center gap-1.5 justify-self-start py-2 text-sm font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {t("circle.searchBooks", { q })}
        <span
          aria-hidden
          className="transition-[translate] duration-(--motion-fast) group-hover/s:translate-x-1"
        >
          →
        </span>
      </Link>
    </div>
  );
}

function Rows({ columns, children }: { columns: 1 | 2; children: React.ReactNode }) {
  return (
    <ul className={cn("grid border-t border-ink", columns === 2 && "lg:grid-cols-2 lg:gap-x-10")}>
      {children}
    </ul>
  );
}

function BrowseLink() {
  const t = useT();
  return (
    <Link
      href={routes.books()}
      className="group/b inline-flex items-center gap-1.5 justify-self-end py-1 text-xs font-semibold tracking-[0.06em] text-ink uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      {t("circle.browse")}
      <span
        aria-hidden
        className="transition-[translate] duration-(--motion-fast) group-hover/b:translate-x-1"
      >
        →
      </span>
    </Link>
  );
}

/**
 * One writer in the directory. Their card is the one loaded with the page (starters) or
 * their cached author page (search results). Rises in on arrival, 40ms after the one
 * above it (at most five steps).
 */
function WriterRow({
  slug,
  name,
  initial,
  index,
}: {
  slug: string;
  name: string;
  initial?: WriterCard;
  index: number;
}) {
  const circle = useCircle();
  const { card } = useWriter(slug, initial);
  const following = circle.follows(slug);

  return (
    <li
      data-wl-in=""
      style={{ animationDelay: `${Math.min(index, 5) * 40}ms` }}
      className="group/writer grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-b border-line py-3 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]"
    >
      <Portrait name={name} photo={card?.photo ?? null} sizes="56px" />
      <div className="grid min-w-0 gap-0.5">
        <Link
          href={routes.author(slug)}
          className="truncate font-editorial text-[1.375rem] leading-tight text-ink italic underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {name}
        </Link>
        <WriterMeta card={card} className="truncate text-[0.8125rem]" />
        {card?.photo && <PhotoCredit photo={card.photo} className="truncate" />}
      </div>
      <div className="col-start-2 flex items-center gap-2 sm:col-start-auto">
        <FollowToggle
          name={name}
          following={following}
          onToggle={(on) => circle.setFollowing(card ?? { slug, name }, on)}
        />
        <ViewAuthor slug={slug} name={name} compact />
      </div>
    </li>
  );
}

function RowsSkeleton() {
  return (
    <ul aria-hidden className="grid border-t border-ink">
      {Array.from({ length: 3 }, (_, i) => (
        <li key={i} className="flex items-center gap-4 border-b border-line py-3">
          <span className="aspect-[4/5] w-14 bg-ink/8" />
          <span className="grid flex-1 gap-2">
            <span className="h-5 w-48 bg-ink/8" />
            <span className="h-3 w-32 bg-ink/8" />
          </span>
        </li>
      ))}
    </ul>
  );
}
