"use client";

import type { ShelfEntry } from "@shelfwise/shared";
import { useEffect, useId, useRef, useState } from "react";

import { Arrow } from "@/components/shop/home/Arrow";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useFormat, useT } from "@/i18n/client";
import { countByStatus, filterShelf, readingHistory } from "@/lib/bookshelf";
import { reducedMotion } from "@/lib/motion";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { useBookshelf } from "../use-bookshelf";
import type { JournalView } from "./journal";
import { JournalBooks } from "./JournalBooks";
import { AddBookDialog, ImportExportDialog } from "./JournalDialogs";
import { ReadingChallenge } from "./ReadingChallenge";
import { JOURNAL_PANEL, StatusNav, viewTabId } from "./StatusNav";

/** How long the outgoing shelf fades before the chosen one rises in (wl-out). */
const OUT_MS = 110;

/**
 * ★ Account → Bookshelf, "Between the pages." (CHECKLIST 25.6): the reader's journal.
 * The year's reading challenge, then the shelves (Want to read / Reading / Read, and No
 * status, All, History) with their real counts, search and tags, and the library tools
 * (a book from elsewhere, import and export) as quiet actions in dialogs.
 *
 * Everything is the shelf's one query (useBookshelf), shared with the overview and the
 * book pages' shelf box, so a change anywhere shows everywhere. Switching shelves: the
 * tab changes at once, the books on screen fade (110ms), the chosen shelf rises in
 * (280ms); the data is already here, so nothing waits on the network.
 */
export function BookshelfJournal() {
  const t = useT();
  const { query } = useBookshelf();
  const [picked, setPicked] = useState<JournalView | null>(null);
  const [outgoing, setOutgoing] = useState<JournalView | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [dialog, setDialog] = useState<"add" | "io" | null>(null);
  // Counts openings of Import & export, so each one starts fresh (no file, no old result).
  const [ioRound, setIoRound] = useState(0);
  const openIo = () => {
    setIoRound((n) => n + 1);
    setDialog("io");
  };
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchId = useId();
  const year = new Date().getFullYear();
  useEffect(() => () => clearTimeout(timer.current), []);

  if (query.isPending) return <JournalSkeleton />;
  if (query.isError) {
    return (
      <div className="pt-6">
        <ErrorState title={t("shelfView.error")} onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const { entries, tags, goals } = query.data;
  const counts = countByStatus(entries);
  // Opens on what's in progress, else the to-read pile, else everything, chosen once:
  // emptying a shelf (its last book moved on) never switches the reader away from it.
  const view: JournalView =
    picked ?? (counts.READING > 0 ? "READING" : counts.WANT_TO_READ > 0 ? "WANT_TO_READ" : "ALL");
  if (picked === null && entries.length > 0) setPicked(view);
  const shownView = outgoing ?? view;

  const select = (next: JournalView) => {
    if (next === view) return;
    clearTimeout(timer.current);
    setPicked(next);
    if (reducedMotion()) return setOutgoing(null);
    setOutgoing((was) => was ?? view);
    timer.current = setTimeout(() => setOutgoing(null), OUT_MS);
  };

  const dialogs = (
    <>
      <AddBookDialog open={dialog === "add"} onClose={() => setDialog(null)} />
      <ImportExportDialog
        key={ioRound}
        open={dialog === "io"}
        onClose={() => setDialog(null)}
        entries={entries}
      />
    </>
  );

  return (
    <div className="grid gap-5 pt-4 lg:gap-6 lg:pt-5">
      <div data-ed-section="" style={{ "--d": 0 } as React.CSSProperties}>
        <ReadingChallenge entries={entries} goals={goals} year={year} />
      </div>

      {entries.length === 0 ? (
        <div
          key="empty"
          data-wl-in=""
          className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)] lg:gap-6"
        >
          <FirstChapter />
          <LibraryActions onAdd={() => setDialog("add")} onImport={openIo} />
        </div>
      ) : (
        <div key="shelf" data-wl-in="" className="grid gap-4">
          <StatusNav view={view} counts={counts} onSelect={select} />

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            {shownView === "HISTORY" ? (
              <span />
            ) : (
              <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
                <label htmlFor={searchId} className="relative flex items-center">
                  <span className="sr-only">{t("shelfView.search")}</span>
                  <svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    className="pointer-events-none absolute left-0 size-4 text-ink-muted"
                  >
                    <circle
                      cx="7"
                      cy="7"
                      r="4.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    />
                    <path d="M10.5 10.5l3 3" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                  <input
                    id={searchId}
                    type="search"
                    placeholder={t("shelfView.searchPlaceholder")}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="h-9 w-56 border-b border-ink/25 bg-transparent pl-6 text-sm text-ink transition-[border-color] duration-(--motion-fast) placeholder:text-ink-muted/80 hover:border-ink focus-visible:border-ink focus-visible:outline-none"
                  />
                </label>
                {tags.length > 0 && (
                  <div
                    role="group"
                    aria-label={t("shelfView.tag")}
                    className="flex flex-wrap gap-x-3 gap-y-1"
                  >
                    {tags.map((name) => (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={tag === name}
                        onClick={() => setTag(tag === name ? null : name)}
                        className="text-xs text-ink-muted underline-offset-2 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:underline"
                      >
                        #{name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <QuietAction onClick={() => setDialog("add")} icon="plus">
                {t("shelfView.addElsewhere")}
              </QuietAction>
              <QuietAction onClick={openIo} icon="arrow">
                {t("shelfView.importExport")}
              </QuietAction>
            </div>
          </div>

          <div
            id={JOURNAL_PANEL}
            role="tabpanel"
            aria-labelledby={viewTabId(view)}
            aria-busy={outgoing ? true : undefined}
          >
            <div
              key={shownView}
              data-wl-in={outgoing ? undefined : ""}
              data-wl-out={outgoing ? "" : undefined}
            >
              {shownView === "HISTORY" ? (
                <History entries={entries} />
              ) : (
                <Shelf
                  view={shownView}
                  entries={filterShelf(entries, { status: shownView, tag, query: text })}
                  filtered={tag !== null || text.trim() !== ""}
                  onTag={(name) => {
                    setTag(name);
                    select("ALL");
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}
      {dialogs}
    </div>
  );
}

function Shelf({
  view,
  entries,
  filtered,
  onTag,
}: {
  view: Exclude<JournalView, "HISTORY">;
  entries: ShelfEntry[];
  filtered: boolean;
  onTag: (tag: string) => void;
}) {
  const t = useT();
  if (entries.length === 0) {
    const status = view === "WANT_TO_READ" || view === "READING" || view === "READ" ? view : null;
    return (
      <p className="max-w-xl border-l-2 border-vermilion py-1 pl-4 font-editorial text-lg leading-snug text-ink-muted italic">
        {status && !filtered ? t(`journal.shelfEmpty.${status}`) : t("shelfView.nothing")}
      </p>
    );
  }
  return <JournalBooks entries={entries} view={view} onTag={onTag} />;
}

function QuietAction({
  onClick,
  icon,
  children,
}: {
  onClick: () => void;
  icon: "plus" | "arrow";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className="group/act inline-flex h-9 items-center gap-2 text-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <span className="underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) group-hover/act:decoration-current">
        {children}
      </span>
      {icon === "plus" ? (
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="size-3.5 transition-[rotate] duration-(--motion-fast) ease-page group-hover/act:rotate-90"
        >
          <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      ) : (
        <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/act:translate-x-(--hover-nudge)" />
      )}
    </button>
  );
}

/**
 * An empty shelf: one compact periwinkle field, type only. "YOUR FIRST CHAPTER", "EVERY
 * READER / starts somewhere.", what can go here, the plain fact that buying doesn't put
 * a book here, and "EXPLORE BOOKS →".
 */
function FirstChapter() {
  const t = useT();
  return (
    <section
      aria-labelledby="journal-empty-title"
      className="grid content-between gap-7 bg-[#909dec] p-6 text-[#171714] sm:p-8 lg:min-h-[16rem] lg:px-10"
    >
      <p className="text-xs font-semibold tracking-[0.1em] uppercase">
        {t("journal.empty.kicker")}
      </p>
      <div className="grid gap-3">
        <h2
          id="journal-empty-title"
          className="text-[clamp(2rem,1.4rem+2vw,3.25rem)] leading-[0.88] tracking-[-0.045em]"
        >
          <span className="block font-black uppercase">{t("journal.empty.line1")}</span>
          <em className="block pb-[0.1em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
            {t("journal.empty.line2")}
            <span className="text-[#dc412c]">.</span>
          </em>
        </h2>
        <p className="max-w-md text-base leading-snug">
          {t("journal.empty.text")}
          <span className="block pt-1 text-sm opacity-80">{t("journal.empty.note")}</span>
        </p>
        <Link
          href={routes.books()}
          className="group/go mt-1 inline-flex h-11 items-center gap-3 justify-self-start bg-[#171714] px-5 text-xs font-semibold tracking-[0.08em] text-[#f3f0e7] uppercase transition-[background-color] duration-(--motion-fast) ease-page hover:bg-[#2b2b27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714]"
        >
          {t("wishPage.empty.explore")}
          <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/go:translate-x-(--hover-nudge)" />
        </Link>
      </div>
    </section>
  );
}

/** Beside the empty shelf: the two ways to fill it without the shop. */
function LibraryActions({ onAdd, onImport }: { onAdd: () => void; onImport: () => void }) {
  const t = useT();
  const row =
    "group/row flex items-center justify-between gap-4 border-b border-line py-3.5 text-left text-base text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink";
  return (
    <div className="grid content-start border-t border-ink">
      <p className="pt-3 pb-1 text-[0.6875rem] font-semibold tracking-[0.1em] text-ink-muted uppercase">
        {t("journal.makeItYours")}
      </p>
      <button type="button" onClick={onAdd} aria-haspopup="dialog" className={row}>
        {t("shelfView.addElsewhere")}
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="size-4 transition-[rotate] duration-(--motion-fast) ease-page group-hover/row:rotate-90"
        >
          <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      <button type="button" onClick={onImport} aria-haspopup="dialog" className={row}>
        {t("shelfView.importExport")}
        <Arrow className="size-4 transition-[translate] duration-(--motion-fast) ease-page group-hover/row:translate-x-(--hover-nudge)" />
      </button>
    </div>
  );
}

/**
 * The reading history: finished books by year, newest first, as an index. The year in
 * large regular numerals with its real count; each book a row with its rating and date.
 */
function History({ entries }: { entries: ShelfEntry[] }) {
  const years = readingHistory(entries);
  const t = useT();
  const format = useFormat();
  if (years.length === 0) {
    return (
      <p className="max-w-xl border-l-2 border-vermilion py-1 pl-4 font-editorial text-lg leading-snug text-ink-muted italic">
        {t("shelfView.historyEmpty")}
      </p>
    );
  }
  return (
    <div className="grid gap-8">
      {years.map(({ year, entries: list }) => (
        <section
          key={year ?? "undated"}
          aria-labelledby={`history-${year ?? "undated"}`}
          className="grid gap-x-10 gap-y-3 border-t border-ink pt-3 md:grid-cols-[10rem_minmax(0,1fr)]"
        >
          <h2 id={`history-${year ?? "undated"}`} className="grid content-start gap-1">
            <span className="text-[clamp(2rem,1.6rem+1.2vw,2.75rem)] leading-none font-normal tracking-[-0.04em] tabular-nums">
              {year ?? t("shelfView.noDate")}
            </span>
            <span className="text-sm text-ink-muted">
              {t(list.length === 1 ? "shelfView.books.one" : "shelfView.books.other", {
                count: list.length,
              }).replace(/^·\s*/, "")}
            </span>
          </h2>
          <ol className="grid">
            {list.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 border-b border-line py-2.5 text-sm last:border-b-0"
              >
                <span className="min-w-0">
                  <span className="font-editorial text-lg text-ink italic">{e.title}</span>{" "}
                  <span className="text-ink-muted">· {e.author}</span>
                </span>
                <span
                  className={cn("flex items-baseline gap-3 text-xs text-ink-muted tabular-nums")}
                >
                  {e.rating !== null && (
                    <span
                      aria-label={t("entry.myRating", { rating: e.rating })}
                      className="text-ink"
                    >
                      <span aria-hidden>{"★".repeat(e.rating)}</span>
                    </span>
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

function JournalSkeleton() {
  return (
    <div aria-hidden className="grid gap-5 pt-4 lg:gap-6 lg:pt-5">
      <Skeleton className="h-52 w-full rounded-none" />
      <Skeleton className="h-14 w-full rounded-none" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-64 w-full rounded-none" />
        <Skeleton className="h-64 w-full rounded-none" />
      </div>
    </div>
  );
}
