"use client";

import { SHELF_STATUS_LABEL, SHELF_STATUSES, type ShelfEntry } from "@shelfwise/shared";
import Link from "next/link";
import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { countByStatus, filterShelf, readingHistory, type ShelfFilter } from "@/lib/bookshelf";
import { formatDate } from "@/lib/order-status";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { ShelfEntryCard } from "./ShelfEntryCard";
import { AddFromElsewhere, ImportExport, ReadingGoalCard } from "./ShelfTools";
import { useBookshelf } from "./use-bookshelf";

type View = ShelfFilter | "HISTORY";
const VIEWS: { id: View; label: string }[] = [
  ...SHELF_STATUSES.map((s) => ({ id: s, label: SHELF_STATUS_LABEL[s] })),
  { id: "NONE", label: "No status" },
  { id: "ALL", label: "All" },
  { id: "HISTORY", label: "History" },
];

/**
 * ★ Account → Bookshelf (CHECKLIST 25.6): this year's goal, the shelf by status (Want to
 * read / Reading / Read / no status / all) with tag and text filters, the reading history
 * by year, a book from elsewhere, and CSV import / export.
 */
export function BookshelfView() {
  const { query } = useBookshelf();
  const [picked, setView] = useState<View | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [panel, setPanel] = useState<"add" | "import" | null>(null);
  const searchId = useId();
  const year = new Date().getFullYear();

  if (query.isPending) return <Skeleton className="h-96 w-full" />;
  if (query.isError) {
    return <ErrorState title="Couldn't load your bookshelf" onRetry={() => void query.refetch()} />;
  }
  const { entries, tags, goals } = query.data;
  const counts = countByStatus(entries);
  // Opens on what's in progress, else the to-read pile, else everything.
  const view: View =
    picked ?? (counts.READING > 0 ? "READING" : counts.WANT_TO_READ > 0 ? "WANT_TO_READ" : "ALL");
  const shown = view === "HISTORY" ? [] : filterShelf(entries, { status: view, tag, query: text });

  return (
    <div className="grid gap-6">
      <ReadingGoalCard entries={entries} goals={goals} year={year} />

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={panel === "add" ? "primary" : "secondary"}
          size="sm"
          aria-expanded={panel === "add"}
          onClick={() => setPanel(panel === "add" ? null : "add")}
        >
          Add a book from elsewhere
        </Button>
        <Button
          type="button"
          variant={panel === "import" ? "primary" : "secondary"}
          size="sm"
          aria-expanded={panel === "import"}
          onClick={() => setPanel(panel === "import" ? null : "import")}
        >
          Import / export
        </Button>
      </div>
      {panel === "add" && <AddFromElsewhere onDone={() => setPanel(null)} />}
      {panel === "import" && <ImportExport entries={entries} />}

      {entries.length === 0 ? (
        <EmptyState
          title="Your bookshelf is empty"
          description="Mark books as Want to read, Reading or Read on their page, add one from elsewhere, or import a Goodreads export. Buying a book doesn't put it here."
          action={
            <Link
              href={routes.books()}
              className="text-sm text-accent underline-offset-4 hover:underline"
            >
              Browse books
            </Link>
          }
        />
      ) : (
        <>
          <div role="group" aria-label="Show" className="flex flex-wrap gap-1.5">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={view === v.id}
                onClick={() => setView(v.id)}
                className={cn(
                  "rounded-full border border-line px-3 py-1 text-sm text-ink hover:border-line-strong focus-visible:outline-2 focus-visible:outline-ring",
                  "aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper",
                )}
              >
                {v.label}
                {v.id !== "HISTORY" && (
                  <span className="ml-1.5 text-xs opacity-70">{counts[v.id]}</span>
                )}
              </button>
            ))}
          </div>

          {view === "HISTORY" ? (
            <ReadingHistory entries={entries} />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor={searchId} className="sr-only">
                  Search your bookshelf
                </label>
                <Input
                  id={searchId}
                  type="search"
                  placeholder="Title, author or ISBN"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="max-w-xs"
                />
                {tags.length > 0 && (
                  <div role="group" aria-label="Tag" className="flex flex-wrap gap-1.5">
                    {tags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={tag === t}
                        onClick={() => setTag(tag === t ? null : t)}
                        className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-ring aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {shown.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-muted">
                  Nothing here with these filters.
                </p>
              ) : (
                <ul>
                  {shown.map((e) => (
                    <ShelfEntryCard
                      key={e.id}
                      entry={e}
                      onTag={(t) => {
                        setTag(t);
                        setView("ALL");
                      }}
                    />
                  ))}
                </ul>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

/** Finished books by year, newest first (books marked Read without a date last). */
function ReadingHistory({ entries }: { entries: ShelfEntry[] }) {
  const years = readingHistory(entries);
  if (years.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-ink-muted">Books you mark Read show up here.</p>
    );
  }
  return (
    <div className="grid gap-8">
      {years.map(({ year, entries: list }) => (
        <section
          key={year ?? "undated"}
          aria-labelledby={`history-${year ?? "undated"}`}
          className="grid gap-3"
        >
          <h2 id={`history-${year ?? "undated"}`} className="font-serif text-2xl">
            {year ?? "No date"}{" "}
            <span className="text-base text-ink-muted">
              · {list.length} {list.length === 1 ? "book" : "books"}
            </span>
          </h2>
          <ol className="grid gap-1.5">
            {list.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm"
              >
                <span>
                  <span className="text-ink">{e.title}</span>{" "}
                  <span className="text-ink-muted">· {e.author}</span>
                </span>
                <span className="text-xs text-ink-muted">
                  {e.rating !== null && (
                    <span className="mr-2 text-accent">{"★".repeat(e.rating)}</span>
                  )}
                  {e.finishedOn && formatDate(`${e.finishedOn}T12:00:00Z`)}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
