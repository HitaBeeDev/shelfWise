"use client";

import {
  SHELF_AUTHOR_MAX,
  SHELF_NOTES_MAX,
  SHELF_STATUSES,
  SHELF_TAGS_PER_BOOK,
  SHELF_TITLE_MAX,
  type ShelfEntry,
  type ShelfImportResult,
  type ShelfStatus,
  type ShelfUpdateInput,
} from "@shelfwise/shared";
import { type FormEvent, type ReactNode, useId, useRef, useState } from "react";

import {
  DialogSection,
  squareButton,
  squareField,
  WishlistDialog,
} from "@/components/account/wishlist/WishlistDialog";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { type ImportProblem, readShelfCsv, shelfToCsv } from "@/lib/bookshelf";
import { cn } from "@/lib/utils";

import { useBookshelf } from "../use-bookshelf";

/** The square native select of the small dialogs. */
const SELECT = cn(squareField, "appearance-none pr-9");

function Chevron() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
    >
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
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
  children: ReactNode;
}) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

function Check({
  name,
  defaultChecked,
  label,
  description,
}: {
  name: string;
  defaultChecked: boolean;
  label: string;
  description?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 shrink-0 accent-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      />
      <label htmlFor={id} className="grid gap-0.5 text-sm text-ink">
        {label}
        {description && <span className="text-xs text-ink-muted">{description}</span>}
      </label>
    </div>
  );
}

const text = (f: FormData, name: string) => {
  const value = f.get(name);
  return typeof value === "string" ? value.trim() : "";
};

/**
 * "Add a book from elsewhere": a book that isn't in this shop, typed in (title and author
 * required, ISBN and pages optional), with an optional status and "I own a copy". The
 * fields, checks and API are the shelf's own; it closes once the book is on the shelf.
 */
export function AddBookDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const shelf = useBookshelf();
  const ids = { title: useId(), author: useId(), isbn: useId(), pages: useId(), status: useId() };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const f = new FormData(form);
    const status = text(f, "status");
    shelf.add.mutate(
      {
        title: text(f, "title"),
        author: text(f, "author"),
        isbn: text(f, "isbn") || null,
        pages: text(f, "pages") ? Number(text(f, "pages")) : null,
        status: status ? (status as ShelfStatus) : null,
        owned: f.get("owned") === "on",
      },
      {
        onSuccess: () => {
          form.reset();
          onClose();
        },
      },
    );
  };

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      title={t("journal.addTitle")}
      subtitle={t("journal.addHint")}
    >
      <form key={String(open)} onSubmit={submit} className="grid gap-3.5 px-6 py-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id={ids.title} label={t("entry.title")}>
            <input
              id={ids.title}
              name="title"
              required
              maxLength={SHELF_TITLE_MAX}
              data-autofocus=""
              className={squareField}
            />
          </Field>
          <Field id={ids.author} label={t("entry.author")}>
            <input
              id={ids.author}
              name="author"
              required
              maxLength={SHELF_AUTHOR_MAX}
              className={squareField}
            />
          </Field>
          <Field id={ids.isbn} label={t("entry.isbn")}>
            <input id={ids.isbn} name="isbn" inputMode="numeric" className={squareField} />
          </Field>
          <Field id={ids.pages} label={t("entry.pages")}>
            <input id={ids.pages} name="pages" type="number" min={1} className={squareField} />
          </Field>
        </div>
        <Field id={ids.status} label={t("elsewhere.status")}>
          <div className="relative">
            <select id={ids.status} name="status" defaultValue="" className={SELECT}>
              <option value="">{t("shelf.noStatus")}</option>
              {SHELF_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`shelfStatus.${s}`)}
                </option>
              ))}
            </select>
            <Chevron />
          </div>
        </Field>
        <Check name="owned" defaultChecked label={t("entry.ownCopy")} />
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={squareButton("quiet")}>
            {t("common.cancel")}
          </button>
          <button type="submit" disabled={shelf.add.isPending} className={squareButton("ink")}>
            {t("elsewhere.add")}
          </button>
        </div>
      </form>
    </WishlistDialog>
  );
}

/**
 * Import and export, as a quiet library tool: export the shelf as CSV in Goodreads'
 * columns; import ours or a Goodreads export. The file is read here (lines it can't use
 * are listed), only the rows are sent, in batches with real progress, and the result is
 * what the API reports. Books already on the shelf keep what the reader set.
 */
export function ImportExportDialog({
  open,
  onClose,
  entries,
}: {
  open: boolean;
  onClose: () => void;
  entries: ShelfEntry[];
}) {
  const t = useT();
  const shelf = useBookshelf();
  const localize = useLocalizeMessage();
  const fileRef = useRef<HTMLInputElement>(null);
  const fileId = useId();
  const [ready, setReady] = useState<{
    name: string;
    rows: ReturnType<typeof readShelfCsv>["rows"];
    problems: ImportProblem[];
  } | null>(null);
  const [done, setDone] = useState(0);
  const [result, setResult] = useState<ShelfImportResult | null>(null);

  const exportCsv = () => {
    const blob = new Blob([shelfToCsv(entries)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `shelfwise-bookshelf-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pick = async (file: File | undefined) => {
    setResult(null);
    if (!file) return setReady(null);
    const { rows, problems } = readShelfCsv(await file.text());
    setReady({ name: file.name, rows, problems });
  };

  const start = () => {
    if (!ready) return;
    setDone(0);
    shelf.importRows.mutate(
      { rows: ready.rows, onProgress: setDone },
      {
        onSuccess: (r) => {
          setResult(r);
          setReady(null);
          if (fileRef.current) fileRef.current.value = "";
        },
      },
    );
  };

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      title={t("journal.ioTitle")}
      footer={
        <button
          type="button"
          onClick={onClose}
          className={cn(squareButton("ink"), "h-9 px-5 text-xs tracking-[0.06em] uppercase")}
        >
          {t("wishPage.done")}
        </button>
      }
    >
      <DialogSection label={t("journal.ioExport")}>
        <button
          type="button"
          disabled={entries.length === 0}
          onClick={exportCsv}
          className={cn(squareButton("outline"), "h-9 justify-self-start px-3 text-xs")}
        >
          {t("csv.export", { count: entries.length })}
        </button>
      </DialogSection>

      <DialogSection label={t("journal.ioImport")}>
        <p className="text-sm text-ink-muted">{t("csv.import")}</p>
        <label
          htmlFor={fileId}
          className={cn(
            squareButton("outline"),
            "h-9 cursor-pointer justify-self-start px-3 text-xs has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink",
          )}
        >
          {t("journal.ioChoose")}
          <input
            ref={fileRef}
            id={fileId}
            type="file"
            accept=".csv,text/csv"
            // Cleared on each click, so picking the same file again (after fixing it, or
            // to import it once more) still counts as a new choice: the browser fires no
            // change event for a file that is already selected.
            onClick={(e) => {
              e.currentTarget.value = "";
            }}
            onChange={(e) => void pick(e.target.files?.[0])}
            className="sr-only"
          />
        </label>

        {ready && ready.rows.length === 0 && (
          // Nothing in the file can be imported: say why, plainly, instead of "Import 0".
          <div role="alert" className="grid gap-1 border-l-2 border-danger pl-3 text-sm">
            <p className="font-medium text-ink">{t("csv.nothing", { name: ready.name })}</p>
            {ready.problems[0] && (
              <p className="text-ink-muted">
                {ready.problems.length === 1 && ready.problems[0].line === 1
                  ? localize(ready.problems[0].message)
                  : t("csv.line", {
                      line: ready.problems[0].line,
                      message: localize(ready.problems[0].message),
                    })}
              </p>
            )}
          </div>
        )}

        {ready && ready.rows.length > 0 && (
          <div className="grid gap-2 text-sm" role="status">
            <p className="text-ink">
              {t(ready.rows.length === 1 ? "csv.ready.one" : "csv.ready.other", {
                name: ready.name,
                count: ready.rows.length,
              })}
              {ready.problems.length > 0 &&
                t(ready.problems.length === 1 ? "csv.leftOut.one" : "csv.leftOut.other", {
                  count: ready.problems.length,
                })}
              .
            </p>
            {ready.problems.length > 0 && (
              <ul className="max-h-28 overflow-y-auto border-l border-line pl-3 text-xs text-ink-muted">
                {ready.problems.slice(0, 20).map((p) => (
                  <li key={p.line}>
                    {t("csv.line", { line: p.line, message: localize(p.message) })}
                  </li>
                ))}
                {ready.problems.length > 20 && (
                  <li>{t("csv.more", { count: ready.problems.length - 20 })}</li>
                )}
              </ul>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={shelf.importRows.isPending}
                onClick={start}
                className={cn(squareButton("ink"), "h-9 px-4 text-xs")}
              >
                {shelf.importRows.isPending
                  ? t("csv.importing", { done, total: ready.rows.length })
                  : t("csv.go", { count: ready.rows.length })}
              </button>
              <p className="text-xs text-ink-muted">{t("csv.keep")}</p>
            </div>
          </div>
        )}

        {result && (
          // What the API reports, set apart so it can't be missed.
          <div role="status" className="grid gap-0.5 border-l-2 border-ink pl-3 text-sm">
            <p className="font-medium text-ink">
              {result.added === 0 && result.skipped === 0
                ? t("csv.nothingNew", { count: result.merged })
                : t("csv.result", { added: result.added, merged: result.merged })}
            </p>
            {(result.matched > 0 || result.skipped > 0) && (
              <p className="text-ink-muted">
                {[
                  result.matched > 0 && t("csv.matched", { count: result.matched }),
                  result.skipped > 0 && t("csv.skipped", { count: result.skipped }),
                ]
                  .filter(Boolean)
                  .map((part) => String(part).replace(/^,\s*/, ""))
                  .join(", ")}
              </p>
            )}
          </div>
        )}
      </DialogSection>
    </WishlistDialog>
  );
}

/**
 * A book's reading record: dates, the private rating, tags, notes, "I own a copy", and
 * for a book from elsewhere its title, author, ISBN and pages. Only what changed is
 * sent; the API checks the dates (not in the future, finished after started). Remove
 * takes it off the shelf.
 */
export function EditEntryDialog({
  entry,
  open,
  onClose,
  onRemove,
}: {
  entry: ShelfEntry;
  open: boolean;
  onClose: () => void;
  onRemove: () => void;
}) {
  const t = useT();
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
    const orNull = (v: string) => (v === "" ? null : v);
    const num = (v: string) => (v === "" ? null : Number(v));
    const next = {
      startedOn: orNull(text(f, "startedOn")),
      finishedOn: orNull(text(f, "finishedOn")),
      rating: num(text(f, "rating")),
      owned: f.get("owned") === "on",
      notes: text(f, "notes"),
      tags: text(f, "tags")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      ...(fromElsewhere && {
        title: text(f, "title"),
        author: text(f, "author"),
        isbn: orNull(text(f, "isbn")),
        pages: num(text(f, "pages")),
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
    if (Object.keys(body).length === 0) return onClose();
    shelf.update.mutate({ id: entry.id, body }, { onSuccess: onClose });
  };

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      kicker={entry.author}
      title={entry.title}
      description={t("journal.editTitle")}
    >
      <form
        key={`${entry.updatedAt}:${String(open)}`}
        onSubmit={submit}
        className="grid gap-3.5 px-6 py-4"
      >
        {fromElsewhere && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id={ids.title} label={t("entry.title")}>
              <input
                id={ids.title}
                name="title"
                defaultValue={entry.title}
                required
                maxLength={SHELF_TITLE_MAX}
                className={squareField}
              />
            </Field>
            <Field id={ids.author} label={t("entry.author")}>
              <input
                id={ids.author}
                name="author"
                defaultValue={entry.author}
                required
                maxLength={SHELF_AUTHOR_MAX}
                className={squareField}
              />
            </Field>
            <Field id={ids.isbn} label={t("entry.isbn")}>
              <input
                id={ids.isbn}
                name="isbn"
                defaultValue={entry.isbn ?? ""}
                inputMode="numeric"
                className={squareField}
              />
            </Field>
            <Field id={ids.pages} label={t("entry.pages")}>
              <input
                id={ids.pages}
                name="pages"
                type="number"
                min={1}
                defaultValue={entry.pages ?? ""}
                className={squareField}
              />
            </Field>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <Field id={ids.started} label={t("entry.startedLabel")}>
            <input
              id={ids.started}
              name="startedOn"
              type="date"
              defaultValue={entry.startedOn ?? ""}
              className={squareField}
            />
          </Field>
          <Field id={ids.finished} label={t("entry.finishedLabel")}>
            <input
              id={ids.finished}
              name="finishedOn"
              type="date"
              defaultValue={entry.finishedOn ?? ""}
              className={squareField}
            />
          </Field>
          <Field id={ids.rating} label={t("entry.rating")}>
            <div className="relative">
              <select
                id={ids.rating}
                name="rating"
                defaultValue={entry.rating ?? ""}
                className={SELECT}
              >
                <option value="">{t("entry.noRating")}</option>
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {"★".repeat(r)} {r}
                  </option>
                ))}
              </select>
              <Chevron />
            </div>
          </Field>
        </div>
        <Field
          id={ids.tags}
          label={t("entry.tags")}
          hint={t("entry.tagsHint", { max: SHELF_TAGS_PER_BOOK })}
        >
          <input
            id={ids.tags}
            name="tags"
            defaultValue={entry.tags.join(", ")}
            placeholder={t("entry.tagsPlaceholder")}
            className={squareField}
          />
        </Field>
        <Field id={ids.notes} label={t("entry.notes")}>
          <textarea
            id={ids.notes}
            name="notes"
            rows={3}
            maxLength={SHELF_NOTES_MAX}
            defaultValue={entry.notes ?? ""}
            className={cn(squareField, "h-auto py-2 leading-snug")}
          />
        </Field>
        <Check
          name="owned"
          defaultChecked={entry.owned}
          label={t("entry.ownCopy")}
          description={t(entry.bought ? "entry.ownBought" : "entry.ownElsewhere")}
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <button
            type="button"
            disabled={shelf.remove.isPending}
            onClick={() => {
              onClose();
              onRemove();
            }}
            className="mr-auto text-sm text-ink-muted underline-offset-4 transition-colors duration-(--motion-fast) hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {t("common.remove")}
          </button>
          <button type="button" onClick={onClose} className={squareButton("quiet")}>
            {t("common.cancel")}
          </button>
          <button type="submit" disabled={shelf.update.isPending} className={squareButton("ink")}>
            {t("common.save")}
          </button>
        </div>
      </form>
    </WishlistDialog>
  );
}
