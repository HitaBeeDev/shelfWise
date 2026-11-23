"use client";

import {
  SHELF_NOTES_MAX,
  SHELF_STATUS_LABEL,
  SHELF_STATUSES,
  SHELF_TAGS_PER_BOOK,
  type ShelfEntry,
  type ShelfStatus,
  type ShelfUpdateInput,
} from "@shelfwise/shared";
import Link from "next/link";
import { type FormEvent, useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { progressPercent } from "@/lib/bookshelf";
import { formatDate } from "@/lib/order-status";
import { routes } from "@/lib/routes";

import { useBookshelf } from "./use-bookshelf";

const day = (d: string) => formatDate(`${d}T12:00:00Z`);

/** Private rating as stars (the reader's own, not the shop's average). */
function MyRating({ rating }: { rating: number }) {
  return (
    <span className="text-sm text-accent" aria-label={`Your rating: ${rating} of 5`}>
      <span aria-hidden>{"★".repeat(rating)}</span>
      <span aria-hidden className="text-line-strong">
        {"★".repeat(5 - rating)}
      </span>
    </span>
  );
}

/**
 * One book on the shelf (CHECKLIST 25.6): cover, status (changed in place), dates,
 * progress while reading, the private rating, tags, "bought here" / "owned", the notes,
 * and Edit for everything else. Books from elsewhere have no shop link.
 */
export function ShelfEntryCard({
  entry,
  onTag,
}: {
  entry: ShelfEntry;
  /** Filter the shelf by this tag. */
  onTag: (tag: string) => void;
}) {
  const shelf = useBookshelf();
  const [editing, setEditing] = useState(false);
  const statusId = useId();
  const pageId = useId();
  const percent = progressPercent(entry);
  const save = (body: ShelfUpdateInput, done?: () => void) =>
    shelf.update.mutate({ id: entry.id, body }, { onSuccess: done });

  const cover = entry.book ? (
    <BookCover
      title={entry.book.title}
      authorNames={entry.book.authorNames}
      coverId={entry.book.coverId}
      imageUrl={entry.book.coverUrl}
      genreSlug={entry.book.genre.slug}
      sizes="72px"
      coverSize="M"
    />
  ) : (
    <BookCover title={entry.title} authorNames={entry.author} sizes="72px" coverSize="M" />
  );

  return (
    <li className="grid grid-cols-[4.5rem_1fr] gap-4 border-b border-line py-5 last:border-b-0">
      <div>{cover}</div>
      <div className="grid min-w-0 content-start gap-2">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h3 className="font-serif text-lg leading-snug text-ink">
              {entry.book && entry.inShop ? (
                <Link href={routes.book(entry.book.slug)} className="hover:underline">
                  {entry.title}
                </Link>
              ) : (
                entry.title
              )}
            </h3>
            <p className="text-sm text-ink-muted">{entry.author}</p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor={statusId} className="sr-only">
              Status of {entry.title}
            </label>
            <Select
              id={statusId}
              className="w-40"
              value={entry.status ?? "NONE"}
              disabled={shelf.update.isPending}
              onChange={(e) =>
                save({ status: e.target.value === "NONE" ? null : (e.target.value as ShelfStatus) })
              }
            >
              {SHELF_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {SHELF_STATUS_LABEL[s]}
                </option>
              ))}
              <option value="NONE">No status</option>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
          {entry.bought && <Badge variant="accent">Bought here</Badge>}
          {entry.owned && <Badge variant="outline">Owned</Badge>}
          {entry.book && !entry.inShop && <Badge variant="outline">No longer in the shop</Badge>}
          {!entry.book && <Badge variant="outline">From elsewhere</Badge>}
          {entry.startedOn && <span>Started {day(entry.startedOn)}</span>}
          {entry.finishedOn && <span>Finished {day(entry.finishedOn)}</span>}
          {entry.rating !== null && <MyRating rating={entry.rating} />}
        </div>

        {entry.status === "READING" && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label htmlFor={pageId} className="text-ink-muted">
              Page
            </label>
            <Input
              id={pageId}
              type="number"
              inputMode="numeric"
              min={0}
              max={entry.pages ?? undefined}
              defaultValue={entry.currentPage ?? ""}
              key={entry.currentPage ?? "none"}
              className="h-8 w-20"
              onBlur={(e) => {
                const value = e.target.value === "" ? null : Number(e.target.value);
                if (value !== entry.currentPage) save({ currentPage: value });
              }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
            {entry.pages && <span className="text-ink-muted">of {entry.pages}</span>}
            {percent !== null && (
              <span className="flex items-center gap-2">
                <span
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${entry.title}: ${percent}% read`}
                  className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-sunken"
                >
                  <span className="block h-full bg-accent" style={{ width: `${percent}%` }} />
                </span>
                <span className="text-xs text-ink-muted">{percent}%</span>
              </span>
            )}
          </div>
        )}

        {entry.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
            {entry.tags.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => onTag(t)}
                  className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted hover:border-line-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        )}
        {entry.notes && !editing && (
          <p className="text-sm text-pretty whitespace-pre-line text-ink">{entry.notes}</p>
        )}

        {editing ? (
          <ShelfEntryEditor entry={entry} onDone={() => setEditing(false)} />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-ink-muted hover:text-danger"
              disabled={shelf.remove.isPending}
              onClick={() => shelf.remove.mutate(entry.id)}
            >
              Remove
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

/** Everything about one entry at once; only what changed is sent. */
function ShelfEntryEditor({ entry, onDone }: { entry: ShelfEntry; onDone: () => void }) {
  const shelf = useBookshelf();
  const ids = {
    started: useId(),
    finished: useId(),
    rating: useId(),
    tags: useId(),
    notes: useId(),
    title: useId(),
    author: useId(),
    isbn: useId(),
    pages: useId(),
  };
  const fromElsewhere = entry.book === null;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const text = (name: string) => {
      const value = f.get(name);
      return typeof value === "string" ? value.trim() : "";
    };
    const orNull = (v: string) => (v === "" ? null : v);
    const num = (v: string) => (v === "" ? null : Number(v));
    const next = {
      startedOn: orNull(text("startedOn")),
      finishedOn: orNull(text("finishedOn")),
      rating: num(text("rating")),
      owned: f.get("owned") === "on",
      notes: text("notes"),
      tags: text("tags")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      ...(fromElsewhere && {
        title: text("title"),
        author: text("author"),
        isbn: orNull(text("isbn")),
        pages: num(text("pages")),
      }),
    };
    const before: Record<string, unknown> = {
      startedOn: entry.startedOn,
      finishedOn: entry.finishedOn,
      rating: entry.rating,
      owned: entry.owned,
      notes: entry.notes ?? "",
      tags: entry.tags,
      title: entry.title,
      author: entry.author,
      isbn: entry.isbn,
      pages: entry.pages,
    };
    const body = Object.fromEntries(
      Object.entries(next).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])),
    ) as ShelfUpdateInput;
    if (Object.keys(body).length === 0) return onDone();
    shelf.update.mutate({ id: entry.id, body }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-md border border-line bg-surface p-4">
      {fromElsewhere && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id={ids.title} label="Title">
            <Input
              id={ids.title}
              name="title"
              defaultValue={entry.title}
              required
              maxLength={200}
            />
          </Field>
          <Field id={ids.author} label="Author">
            <Input
              id={ids.author}
              name="author"
              defaultValue={entry.author}
              required
              maxLength={120}
            />
          </Field>
          <Field id={ids.isbn} label="ISBN (optional)">
            <Input id={ids.isbn} name="isbn" defaultValue={entry.isbn ?? ""} inputMode="numeric" />
          </Field>
          <Field id={ids.pages} label="Pages (optional)">
            <Input
              id={ids.pages}
              name="pages"
              type="number"
              min={1}
              defaultValue={entry.pages ?? ""}
            />
          </Field>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field id={ids.started} label="Started">
          <Input
            id={ids.started}
            name="startedOn"
            type="date"
            defaultValue={entry.startedOn ?? ""}
          />
        </Field>
        <Field id={ids.finished} label="Finished">
          <Input
            id={ids.finished}
            name="finishedOn"
            type="date"
            defaultValue={entry.finishedOn ?? ""}
          />
        </Field>
        <Field id={ids.rating} label="Your rating (private)">
          <Select id={ids.rating} name="rating" defaultValue={entry.rating ?? ""}>
            <option value="">No rating</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                {"★".repeat(r)} {r}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field
        id={ids.tags}
        label="Tags"
        hint={`Your own shelves, separated by commas (up to ${SHELF_TAGS_PER_BOOK})`}
      >
        <Input
          id={ids.tags}
          name="tags"
          defaultValue={entry.tags.join(", ")}
          placeholder="book club, summer 2026"
        />
      </Field>
      <Field id={ids.notes} label="Private notes">
        <Textarea
          id={ids.notes}
          name="notes"
          rows={3}
          maxLength={SHELF_NOTES_MAX}
          defaultValue={entry.notes ?? ""}
        />
      </Field>
      <Checkbox
        name="owned"
        defaultChecked={entry.owned}
        label="I own a copy"
        description={
          entry.bought
            ? "You bought it here, so the book page says so anyway."
            : "From another shop, a gift, a library sale … The book page will say you own it."
        }
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={shelf.update.isPending}>
          Save
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
