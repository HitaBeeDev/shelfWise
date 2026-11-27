"use client";

import {
  SHELF_NOTES_MAX,
  SHELF_STATUSES,
  SHELF_TAGS_PER_BOOK,
  type ShelfEntry,
  type ShelfStatus,
  type ShelfUpdateInput,
} from "@shelfwise/shared";
import { type FormEvent, useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Link, useFormat, useT } from "@/i18n/client";
import { progressPercent } from "@/lib/bookshelf";
import { routes } from "@/lib/routes";

import { useBookshelf } from "./use-bookshelf";

/** Private rating as stars (the reader's own, not the shop's average). */
function MyRating({ rating }: { rating: number }) {
  const t = useT();
  return (
    <span className="text-sm text-accent" aria-label={t("entry.myRating", { rating })}>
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
  const t = useT();
  const format = useFormat();
  const day = (d: string) => format.date(`${d}T12:00:00Z`);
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
              {t("entry.statusOf", { title: entry.title })}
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
                  {t(`shelfStatus.${s}`)}
                </option>
              ))}
              <option value="NONE">{t("shelf.noStatus")}</option>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
          {entry.bought && <Badge variant="accent">{t("entry.bought")}</Badge>}
          {entry.owned && <Badge variant="outline">{t("entry.owned")}</Badge>}
          {entry.book && !entry.inShop && <Badge variant="outline">{t("entry.gone")}</Badge>}
          {!entry.book && <Badge variant="outline">{t("entry.elsewhere")}</Badge>}
          {entry.startedOn && <span>{t("entry.started", { date: day(entry.startedOn) })}</span>}
          {entry.finishedOn && <span>{t("entry.finished", { date: day(entry.finishedOn) })}</span>}
          {entry.rating !== null && <MyRating rating={entry.rating} />}
        </div>

        {entry.status === "READING" && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label htmlFor={pageId} className="text-ink-muted">
              {t("entry.page")}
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
            {entry.pages && (
              <span className="text-ink-muted">{t("entry.of", { pages: entry.pages })}</span>
            )}
            {percent !== null && (
              <span className="flex items-center gap-2">
                <span
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={t("entry.percentRead", { title: entry.title, percent })}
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
          <ul className="flex flex-wrap gap-1.5" aria-label={t("entry.tags")}>
            {entry.tags.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => onTag(name)}
                  className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted hover:border-line-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {name}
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
              {t("common.edit")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-ink-muted hover:text-danger"
              disabled={shelf.remove.isPending}
              onClick={() => shelf.remove.mutate(entry.id)}
            >
              {t("common.remove")}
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
  const t = useT();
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
          <Field id={ids.title} label={t("entry.title")}>
            <Input
              id={ids.title}
              name="title"
              defaultValue={entry.title}
              required
              maxLength={200}
            />
          </Field>
          <Field id={ids.author} label={t("entry.author")}>
            <Input
              id={ids.author}
              name="author"
              defaultValue={entry.author}
              required
              maxLength={120}
            />
          </Field>
          <Field id={ids.isbn} label={t("entry.isbn")}>
            <Input id={ids.isbn} name="isbn" defaultValue={entry.isbn ?? ""} inputMode="numeric" />
          </Field>
          <Field id={ids.pages} label={t("entry.pages")}>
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
        <Field id={ids.started} label={t("entry.startedLabel")}>
          <Input
            id={ids.started}
            name="startedOn"
            type="date"
            defaultValue={entry.startedOn ?? ""}
          />
        </Field>
        <Field id={ids.finished} label={t("entry.finishedLabel")}>
          <Input
            id={ids.finished}
            name="finishedOn"
            type="date"
            defaultValue={entry.finishedOn ?? ""}
          />
        </Field>
        <Field id={ids.rating} label={t("entry.rating")}>
          <Select id={ids.rating} name="rating" defaultValue={entry.rating ?? ""}>
            <option value="">{t("entry.noRating")}</option>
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
        label={t("entry.tags")}
        hint={t("entry.tagsHint", { max: SHELF_TAGS_PER_BOOK })}
      >
        <Input
          id={ids.tags}
          name="tags"
          defaultValue={entry.tags.join(", ")}
          placeholder={t("entry.tagsPlaceholder")}
        />
      </Field>
      <Field id={ids.notes} label={t("entry.notes")}>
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
        label={t("entry.ownCopy")}
        description={t(entry.bought ? "entry.ownBought" : "entry.ownElsewhere")}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={shelf.update.isPending}>
          {t("common.save")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {t("common.cancel")}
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
