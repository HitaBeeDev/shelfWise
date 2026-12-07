"use client";

import type { ShelfEntry, ShelfStatus } from "@shelfwise/shared";
import { type CSSProperties, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

import { pad2 } from "@/components/account/edition/edition-data";
import { BookCover } from "@/components/shop/BookCover";
import { toneForBook } from "@/components/shop/home/gallery-tones";
import { useToast } from "@/components/ui/Toast";
import { Link, useFormat, useT } from "@/i18n/client";
import { progressPercent, type ShelfFilter } from "@/lib/bookshelf";
import { routes } from "@/lib/routes";
import { leave, useFlip } from "@/lib/use-flip";
import { cn } from "@/lib/utils";

import { useBookshelf } from "../use-bookshelf";
import { compositionOf, type JournalComposition, orderFor, STATUS_CHOICES } from "./journal";
import { EditEntryDialog } from "./JournalDialogs";

const GRID: Record<JournalComposition, string> = {
  feature: "grid gap-4 md:grid-cols-2 lg:gap-5",
  gallery: "grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6",
  compact: "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6",
};

/** A shelf book's tone: from the shop edition, else steadily from the entry. */
const toneOf = (e: ShelfEntry) => toneForBook(e.book?.id ?? e.id);

/**
 * ★ One shelf of the journal, set by its size and kind (compositionOf): books being read
 * as features (the cover large beside the page they're on), one or two as features,
 * three or four as a spacious gallery, more as a compact cover grid. Read is ordered by
 * finish date, Reading by when it began, Want to read by when it was added
 * (orderFor). No prices, no shop buttons: the record is the point.
 *
 * Moving a book to another shelf is the page's signature: it fades and shrinks to 97%
 * (170ms) and leaves; its neighbours glide into the gap (FLIP, 400ms); the counts roll;
 * the record changes optimistically and rolls back, with the book returning, if the API
 * refuses. Focus moves to the neighbour's shelf button so the keyboard keeps its place.
 * Marking a book Read says so quietly; the year's challenge updates from the saved
 * record (its finish date).
 */
export function JournalBooks({
  entries,
  view,
  onTag,
}: {
  entries: ShelfEntry[];
  view: ShelfFilter;
  onTag: (tag: string) => void;
}) {
  const t = useT();
  const toast = useToast();
  const shelf = useBookshelf();
  const listRef = useRef<HTMLUListElement>(null);
  const books = orderFor(entries, view);
  const composition = compositionOf(view, books.length);
  const [editing, setEditing] = useState<{ id: string; open: boolean } | null>(null);
  const editingEntry = editing && entries.find((e) => e.id === editing.id);

  useFlip(listRef, books.map((b) => b.id).join("|"), composition);

  const move = async (entry: ShelfEntry, status: ShelfStatus | null) => {
    if (status === entry.status) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-flip="${CSS.escape(entry.id)}"]`);
    const leaves = view !== "ALL" && view !== status;
    // Where focus goes once the book has left: its neighbour's shelf button.
    const neighbour = (el?.nextElementSibling ?? el?.previousElementSibling) as HTMLElement | null;
    const out = leaves ? leave(el) : null;
    await out?.done;
    try {
      await shelf.status.mutateAsync({ id: entry.id, status });
      if (leaves) neighbour?.querySelector<HTMLElement>("[data-status-button]")?.focus();
      if (status === "READ") {
        toast({ title: t("journal.markedRead"), description: entry.title, variant: "success" });
      } else if (status === "READING") {
        toast({ title: t("journal.markedReading"), description: entry.title, variant: "success" });
      }
    } catch {
      out?.restore();
    }
  };

  const remove = async (entry: ShelfEntry) => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-flip="${CSS.escape(entry.id)}"]`);
    const out = leave(el);
    await out.done;
    shelf.remove.mutate(entry.id, { onError: out.restore });
  };

  return (
    <>
      <ul
        ref={listRef}
        data-journal-composition={composition}
        className={cn("relative", GRID[composition])}
      >
        {books.map((entry, i) => (
          <li key={entry.id} data-flip={entry.id}>
            {composition === "feature" ? (
              <BookFeature
                entry={entry}
                n={i + 1}
                onMove={(s) => void move(entry, s)}
                onEdit={() => setEditing({ id: entry.id, open: true })}
                onTag={onTag}
              />
            ) : (
              <BookTile
                entry={entry}
                roomy={composition === "gallery"}
                onMove={(s) => void move(entry, s)}
                onEdit={() => setEditing({ id: entry.id, open: true })}
              />
            )}
          </li>
        ))}
      </ul>
      {editingEntry && (
        <EditEntryDialog
          key={editingEntry.id}
          entry={editingEntry}
          open={editing?.open ?? false}
          onClose={() => setEditing((e) => e && { ...e, open: false })}
          onRemove={() => void remove(editingEntry)}
        />
      )}
    </>
  );
}

function Cover({ entry, sizes }: { entry: ShelfEntry; sizes: string }) {
  return (
    // Lifts 4px on hover or focus (200ms); never scales.
    <span className="absolute inset-0 block transition-[translate] duration-(--motion-hover) ease-page group-focus-within/book:-translate-y-1 group-hover/book:-translate-y-1 motion-reduce:translate-none">
      {entry.book ? (
        <BookCover
          title={entry.book.title}
          authorNames={entry.book.authorNames}
          coverId={entry.book.coverId}
          imageUrl={entry.book.coverUrl}
          genreSlug={entry.book.genre.slug}
          sizes={sizes}
          fit="contain"
          className="absolute inset-0 aspect-auto h-full"
        />
      ) : (
        <BookCover
          title={entry.title}
          authorNames={entry.author}
          sizes={sizes}
          className="absolute bottom-0 left-1/2 aspect-[2/3] h-full w-auto max-w-full -translate-x-1/2"
        />
      )}
    </span>
  );
}

/** The title, linked to the shop when the edition is still sold (else plain). */
function Title({ entry, className }: { entry: ShelfEntry; className?: string }) {
  return entry.book && entry.inShop ? (
    <Link
      href={routes.book(entry.book.slug)}
      className={cn(
        "underline decoration-transparent decoration-[1.5px] underline-offset-[3px] transition-[text-decoration-color] duration-(--motion-fast) group-hover/book:decoration-current",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current",
        className,
      )}
    >
      {entry.title}
    </Link>
  ) : (
    <span className={className}>{entry.title}</span>
  );
}

/** The dated line a record earns: finished, reading since, or added. */
function When({ entry }: { entry: ShelfEntry }) {
  const t = useT();
  const format = useFormat();
  const day = (d: string) => format.shortDate(`${d}T12:00:00Z`);
  if (entry.status === "READ") {
    return entry.finishedOn
      ? t("entry.finished", { date: day(entry.finishedOn) })
      : t("journal.finishedUndated");
  }
  if (entry.status === "READING" && entry.startedOn) {
    return t("journal.since", { date: day(entry.startedOn) });
  }
  return t("journal.added", { date: format.shortDate(entry.addedAt) });
}

function Stars({ rating }: { rating: number }) {
  const t = useT();
  return (
    <span className="text-sm tracking-[0.08em]" aria-label={t("entry.myRating", { rating })}>
      <span aria-hidden>{"★".repeat(rating)}</span>
      <span aria-hidden className="opacity-30">
        {"★".repeat(5 - rating)}
      </span>
    </span>
  );
}

/** One or two books, or the books being read: the cover large, the record beside it. */
function BookFeature({
  entry,
  n,
  onMove,
  onEdit,
  onTag,
}: {
  entry: ShelfEntry;
  n: number;
  onMove: (status: ShelfStatus | null) => void;
  onEdit: () => void;
  onTag: (tag: string) => void;
}) {
  const t = useT();
  const tone = toneOf(entry);

  return (
    <article
      style={{ "--soft": tone.soft, "--deep": tone.deep } as CSSProperties}
      className="group/book relative grid h-full grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)] gap-5 bg-(--soft) p-4 text-[#171714] sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-7 sm:p-6"
    >
      <div className="relative aspect-[2/3] self-start">
        <Cover entry={entry} sizes="(min-width: 640px) 176px, 136px" />
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <p className="pt-2 text-[0.6875rem] font-semibold tracking-[0.08em] uppercase opacity-75">
            {pad2(n)} <span aria-hidden>/</span> <When entry={entry} />
          </p>
        </div>
        <h3 className="mt-2 line-clamp-3 font-editorial text-[clamp(1.5rem,1.15rem+1vw,2.125rem)] leading-[1.02] [overflow-wrap:anywhere] italic">
          <Title entry={entry} />
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm opacity-80">{entry.author}</p>
        {entry.rating !== null && (
          <p className="mt-2">
            <Stars rating={entry.rating} />
          </p>
        )}
        {entry.notes && (
          <p className="mt-2 line-clamp-3 font-editorial text-base leading-snug italic">
            “{entry.notes}”
          </p>
        )}
        {entry.tags.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1" aria-label={t("entry.tags")}>
            {entry.tags.map((tag) => (
              <li key={tag}>
                <button
                  type="button"
                  onClick={() => onTag(tag)}
                  className="text-xs underline-offset-2 opacity-75 hover:underline hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714]"
                >
                  #{tag}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto grid gap-3 pt-5">
          {entry.status === "READING" && <PageProgress entry={entry} />}
          <div className="flex flex-wrap items-center gap-2">
            <StatusMenu entry={entry} onMove={onMove} tone="field" />
            <EditButton entry={entry} onEdit={onEdit} tone="field" />
          </div>
        </div>
      </div>
    </article>
  );
}

/** Three books or more: the cover on its soft field, the record under it. */
function BookTile({
  entry,
  roomy,
  onMove,
  onEdit,
}: {
  entry: ShelfEntry;
  roomy: boolean;
  onMove: (status: ShelfStatus | null) => void;
  onEdit: () => void;
}) {
  const tone = toneOf(entry);
  const percent = entry.status === "READING" ? progressPercent(entry) : null;

  return (
    <article
      style={{ "--soft": tone.soft, "--deep": tone.deep } as CSSProperties}
      className="group/book relative flex h-full flex-col"
    >
      <div
        className={cn(
          "relative w-full bg-(--soft) transition-[background-color] duration-(--motion-hover) ease-page group-focus-within/book:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)] group-hover/book:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)]",
          roomy
            ? "aspect-[5/6] max-h-[clamp(16rem,calc(100dvh-28rem),22rem)]"
            : "aspect-[4/5] max-h-[clamp(13rem,calc(100dvh-30rem),17rem)]",
        )}
      >
        <div className="absolute inset-x-[14%] top-[9%] bottom-[7%]">
          <Cover
            entry={entry}
            sizes={
              roomy
                ? "(min-width: 1024px) 18vw, (min-width: 768px) 26vw, 40vw"
                : "(min-width: 1280px) 160px, (min-width: 640px) 26vw, 40vw"
            }
          />
        </div>
        {percent !== null && (
          // Real progress only: pages read of the edition's pages.
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-[#171714]/10">
            <span className="block h-full bg-[#171714]" style={{ width: `${percent}%` }} />
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 pt-3">
        <h3
          className={cn(
            "line-clamp-2 leading-[1.25] font-semibold text-ink",
            roomy ? "text-base" : "text-[0.9375rem]",
          )}
        >
          <Title entry={entry} />
        </h3>
        <p className="line-clamp-1 text-[0.8125rem] text-ink-muted">{entry.author}</p>
        <p className="text-[0.6875rem] font-medium tracking-[0.03em] text-ink-muted uppercase">
          <When entry={entry} />
          {percent !== null && <span className="tabular-nums"> · {percent}%</span>}
        </p>
        {entry.rating !== null && (
          <p className="text-ink">
            <Stars rating={entry.rating} />
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
          <StatusMenu entry={entry} onMove={onMove} tone="plain" />
          <EditButton entry={entry} onEdit={onEdit} tone="plain" />
        </div>
      </div>
    </article>
  );
}

/**
 * The page a book being read is on, saved when the field is left or on Enter, with the
 * real share of the edition's pages as a thin bar. Only when the record has pages.
 */
function PageProgress({ entry }: { entry: ShelfEntry }) {
  const t = useT();
  const shelf = useBookshelf();
  const id = useId();
  const percent = progressPercent(entry);

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor={id} className="opacity-80">
          {t("entry.page")}
        </label>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={entry.pages ?? undefined}
          defaultValue={entry.currentPage ?? ""}
          key={entry.currentPage ?? "none"}
          onBlur={(e) => {
            const value = e.target.value === "" ? null : Number(e.target.value);
            if (value !== entry.currentPage) {
              shelf.update.mutate({ id: entry.id, body: { currentPage: value } });
            }
          }}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="h-8 w-20 border border-[#171714]/35 bg-transparent px-2 text-sm tabular-nums hover:border-[#171714] focus-visible:border-[#171714] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#171714]"
        />
        {entry.pages && <span className="opacity-80">{t("entry.of", { pages: entry.pages })}</span>}
        {percent !== null && (
          <span className="ml-auto text-xs tabular-nums opacity-80">{percent}%</span>
        )}
      </div>
      {percent !== null && (
        <span
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t("entry.percentRead", { title: entry.title, percent })}
          className="block h-1 bg-[#171714]/12"
        >
          <span
            className="block h-full bg-[#171714] transition-[width] duration-[450ms] ease-page motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </span>
      )}
    </div>
  );
}

const ACTION = {
  field:
    "border-[#171714]/30 text-[#171714] hover:border-[#171714] focus-visible:outline-[#171714]",
  plain: "border-ink/25 text-ink hover:border-ink focus-visible:outline-ink",
} as const;

function EditButton({
  entry,
  onEdit,
  tone,
}: {
  entry: ShelfEntry;
  onEdit: () => void;
  tone: keyof typeof ACTION;
}) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-haspopup="dialog"
      aria-label={t("journal.options", { title: entry.title })}
      title={t("common.edit")}
      className={cn(
        "grid size-8 place-items-center border transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2",
        ACTION[tone],
      )}
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
        <path
          d="M10.5 3l2.5 2.5-7 7H3.5V10z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/**
 * Which shelf a book is on, and the way to move it: a compact button with the current
 * status that opens a short menu (Want to read, Reading, Read, No status; the current one
 * checked). Arrow keys move through it, Escape closes it and returns focus, a click
 * outside closes it.
 */
function StatusMenu({
  entry,
  onMove,
  tone,
}: {
  entry: ShelfEntry;
  onMove: (status: ShelfStatus | null) => void;
  tone: keyof typeof ACTION;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const label = (s: ShelfStatus | null) => (s ? t(`shelfStatus.${s}`) : t("shelf.noStatus"));

  useEffect(() => {
    if (!open) return;
    rootRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const items = [
      ...(e.currentTarget.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? []),
    ];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    } else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      setOpen(false);
      if (e.key === "Escape") buttonRef.current?.focus();
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        data-status-button=""
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("journal.moveLabel", { title: entry.title, status: label(entry.status) })}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 border px-2.5 text-xs font-medium transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2",
          ACTION[tone],
        )}
      >
        <StatusDot status={entry.status} />
        {label(entry.status)}
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={cn(
            "size-3 transition-[rotate] duration-(--motion-fast)",
            open && "rotate-180",
          )}
        >
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      {open && (
        <ul
          id={menuId}
          role="menu"
          aria-label={t("entry.statusOf", { title: entry.title })}
          onKeyDown={onKeyDown}
          className="absolute bottom-full left-0 z-20 mb-1 grid min-w-44 [animation:wl-in_180ms_cubic-bezier(0.22,1,0.36,1)] border border-ink bg-paper py-1 text-ink shadow-[0_12px_28px_-16px_rgb(23_23_20/0.45)] motion-reduce:[animation:none]"
        >
          {STATUS_CHOICES.map((s) => (
            <li key={s ?? "NONE"} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={entry.status === s}
                onClick={() => {
                  setOpen(false);
                  buttonRef.current?.focus();
                  onMove(s);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-ink/6 focus-visible:bg-ink/8 focus-visible:outline-none aria-checked:font-semibold"
              >
                <StatusDot status={s} />
                {label(s)}
                {entry.status === s && (
                  <svg aria-hidden viewBox="0 0 16 16" className="ml-auto size-3.5">
                    <path
                      d="M3 8.5l3.2 3L13 4.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="square"
                    />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A small mark per shelf: open (want), half (reading), full (read), dashed (none). */
function StatusDot({ status }: { status: ShelfStatus | null }) {
  return (
    <svg aria-hidden viewBox="0 0 10 10" className="size-2.5 shrink-0">
      {status === "READ" ? (
        <circle cx="5" cy="5" r="4" fill="currentColor" />
      ) : status === "READING" ? (
        <>
          <circle cx="5" cy="5" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <path d="M5 1.5a3.5 3.5 0 010 7z" fill="currentColor" />
        </>
      ) : status === "WANT_TO_READ" ? (
        <circle cx="5" cy="5" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
      ) : (
        <circle
          cx="5"
          cy="5"
          r="3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="1.5 1.5"
        />
      )}
    </svg>
  );
}
