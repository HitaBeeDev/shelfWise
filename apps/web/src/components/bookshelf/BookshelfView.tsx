"use client";

import { SHELF_STATUSES, type ShelfEntry } from "@shelfwise/shared";
import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useFormat, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { countByStatus, filterShelf, readingHistory, type ShelfFilter } from "@/lib/bookshelf";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { ShelfEntryCard } from "./ShelfEntryCard";
import { AddFromElsewhere, ImportExport, ReadingGoalCard } from "./ShelfTools";
import { useBookshelf } from "./use-bookshelf";

type View = ShelfFilter | "HISTORY";
const VIEWS: { id: View; label: MessageKey }[] = [
  ...SHELF_STATUSES.map((s) => ({ id: s, label: `shelfStatus.${s}` as const })),
  { id: "NONE", label: "shelf.noStatus" },
  { id: "ALL", label: "shelf.all" },
  { id: "HISTORY", label: "shelf.history" },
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
  const t = useT();

  if (query.isPending) return <Skeleton className="h-96 w-full" />;
  if (query.isError) {
    return <ErrorState title={t("shelfView.error")} onRetry={() => void query.refetch()} />;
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
          {t("shelfView.addElsewhere")}
        </Button>
        <Button
          type="button"
          variant={panel === "import" ? "primary" : "secondary"}
          size="sm"
          aria-expanded={panel === "import"}
          onClick={() => setPanel(panel === "import" ? null : "import")}
        >
          {t("shelfView.importExport")}
        </Button>
      </div>
      {panel === "add" && <AddFromElsewhere onDone={() => setPanel(null)} />}
      {panel === "import" && <ImportExport entries={entries} />}

      {entries.length === 0 ? (
        <EmptyState
          title={t("shelfView.empty")}
          description={t("shelfView.emptyHint")}
          action={
            <Link
              href={routes.books()}
              className="text-sm text-accent underline-offset-4 hover:underline"
            >
              {t("shelfView.browse")}
            </Link>
          }
        />
      ) : (
        <>
          <div role="group" aria-label={t("shelfView.show")} className="flex flex-wrap gap-1.5">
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
                {t(v.label)}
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
                  {t("shelfView.search")}
                </label>
                <Input
                  id={searchId}
                  type="search"
                  placeholder={t("shelfView.searchPlaceholder")}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="max-w-xs"
                />
                {tags.length > 0 && (
                  <div
                    role="group"
                    aria-label={t("shelfView.tag")}
                    className="flex flex-wrap gap-1.5"
                  >
                    {tags.map((name) => (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={tag === name}
                        onClick={() => setTag(tag === name ? null : name)}
                        className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-ring aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent"
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {shown.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-muted">{t("shelfView.nothing")}</p>
              ) : (
                <ul>
                  {shown.map((e) => (
                    <ShelfEntryCard
                      key={e.id}
                      entry={e}
                      onTag={(name) => {
                        setTag(name);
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
  const t = useT();
  const format = useFormat();
  if (years.length === 0) {
    return <p className="py-8 text-center text-sm text-ink-muted">{t("shelfView.historyEmpty")}</p>;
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
            {year ?? t("shelfView.noDate")}{" "}
            <span className="text-base text-ink-muted">
              {t(list.length === 1 ? "shelfView.books.one" : "shelfView.books.other", {
                count: list.length,
              })}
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
                  {e.finishedOn && format.date(`${e.finishedOn}T12:00:00Z`)}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
