"use client";

import {
  READING_GOAL_MAX,
  type ReadingGoal,
  SHELF_STATUSES,
  type ShelfEntry,
  type ShelfImportResult,
  type ShelfStatus,
} from "@shelfwise/shared";
import { type FormEvent, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useLocalizeMessage, useRich, useT } from "@/i18n/client";
import { type ImportProblem, readInYear, readShelfCsv, shelfToCsv } from "@/lib/bookshelf";

import { useBookshelf } from "./use-bookshelf";

/**
 * This year's reading goal (CHECKLIST 25.6): "12 of 24 books" with a bar, or a field to
 * set one. Counts books with status Read and a finish date this year.
 */
export function ReadingGoalCard({
  entries,
  goals,
  year,
}: {
  entries: ShelfEntry[];
  goals: ReadingGoal[];
  year: number;
}) {
  const shelf = useBookshelf();
  const goal = goals.find((g) => g.year === year);
  const [editing, setEditing] = useState(false);
  const id = useId();
  const read = readInYear(entries, year);
  const t = useT();
  const rich = useRich();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const target = Number(new FormData(event.currentTarget).get("target"));
    shelf.goal.mutate({ year, target }, { onSuccess: () => setEditing(false) });
  };

  if (!goal || editing) {
    return (
      <form
        onSubmit={submit}
        className="flex flex-wrap items-end gap-3 rounded-md border border-line bg-surface p-4"
      >
        <div className="grid gap-1.5">
          <label htmlFor={id} className="text-sm font-medium text-ink">
            {t("goal.label", { year })}
          </label>
          <Input
            id={id}
            name="target"
            type="number"
            min={1}
            max={READING_GOAL_MAX}
            required
            defaultValue={goal?.target ?? 12}
            className="w-28"
          />
        </div>
        <Button type="submit" size="md" disabled={shelf.goal.isPending}>
          {t(goal ? "goal.save" : "goal.set")}
        </Button>
        {editing && (
          <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
            {t("common.cancel")}
          </Button>
        )}
        <p className="basis-full text-xs text-ink-muted">
          {t("goal.counts", { year })}
          {read > 0 && t("goal.soFar", { count: read })}
        </p>
      </form>
    );
  }

  const percent = Math.min(100, Math.round((read / goal.target) * 100));
  return (
    <div className="grid gap-3 rounded-md border border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-ink">
          {rich(
            "goal.progress",
            { b: <span className="font-serif text-2xl" /> },
            { read, target: goal.target, year },
          )}
          {read >= goal.target && t("goal.reached")}
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="link" size="sm" onClick={() => setEditing(true)}>
            {t("goal.change")}
          </Button>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="text-ink-muted"
            onClick={() => shelf.goal.mutate({ year, target: null })}
          >
            {t("common.remove")}
          </Button>
        </div>
      </div>
      <div
        role="progressbar"
        aria-valuenow={read}
        aria-valuemin={0}
        aria-valuemax={goal.target}
        aria-label={t("goal.aria", { year })}
        className="h-2 overflow-hidden rounded-full bg-surface-sunken"
      >
        <div className="h-full bg-accent transition-[width]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** A book that isn't from this shop: typed in, optionally marked as owned. */
export function AddFromElsewhere({ onDone }: { onDone: () => void }) {
  const shelf = useBookshelf();
  const ids = { title: useId(), author: useId(), isbn: useId(), pages: useId(), status: useId() };
  const t = useT();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const text = (name: string) => {
      const value = f.get(name);
      return typeof value === "string" ? value.trim() : "";
    };
    const status = text("status");
    shelf.add.mutate(
      {
        title: text("title"),
        author: text("author"),
        isbn: text("isbn") || null,
        pages: text("pages") ? Number(text("pages")) : null,
        status: status ? (status as ShelfStatus) : null,
        owned: f.get("owned") === "on",
      },
      { onSuccess: onDone },
    );
  };

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-md border border-line bg-surface p-4">
      <p className="text-sm text-ink-muted">{t("elsewhere.intro")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labelled id={ids.title} label={t("entry.title")}>
          <Input id={ids.title} name="title" required maxLength={200} />
        </Labelled>
        <Labelled id={ids.author} label={t("entry.author")}>
          <Input id={ids.author} name="author" required maxLength={120} />
        </Labelled>
        <Labelled id={ids.isbn} label={t("entry.isbn")}>
          <Input id={ids.isbn} name="isbn" inputMode="numeric" />
        </Labelled>
        <Labelled id={ids.pages} label={t("entry.pages")}>
          <Input id={ids.pages} name="pages" type="number" min={1} />
        </Labelled>
        <Labelled id={ids.status} label={t("elsewhere.status")}>
          <Select id={ids.status} name="status" defaultValue="">
            <option value="">{t("shelf.noStatus")}</option>
            {SHELF_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`shelfStatus.${s}`)}
              </option>
            ))}
          </Select>
        </Labelled>
      </div>
      <Checkbox name="owned" defaultChecked label={t("entry.ownCopy")} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={shelf.add.isPending}>
          {t("elsewhere.add")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}

/**
 * Export the shelf as CSV (Goodreads' columns) and import ours or a Goodreads export
 * ("My Books → Import and export"). The file is read here; only the rows are sent, in
 * batches. Books already on the shelf keep what you set there.
 */
export function ImportExport({ entries }: { entries: ShelfEntry[] }) {
  const shelf = useBookshelf();
  const fileRef = useRef<HTMLInputElement>(null);
  const fileId = useId();
  const [ready, setReady] = useState<{
    name: string;
    rows: ReturnType<typeof readShelfCsv>["rows"];
    problems: ImportProblem[];
  } | null>(null);
  const [done, setDone] = useState(0);
  const [result, setResult] = useState<ShelfImportResult | null>(null);
  const t = useT();
  const localize = useLocalizeMessage();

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
    <div className="grid gap-4 rounded-md border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={entries.length === 0}
          onClick={exportCsv}
        >
          {t("csv.export", { count: entries.length })}
        </Button>
        <label htmlFor={fileId} className="text-sm text-ink-muted">
          {t("csv.import")}
        </label>
        <input
          ref={fileRef}
          id={fileId}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => void pick(e.target.files?.[0])}
          className="text-sm text-ink-muted file:mr-3 file:rounded-sm file:border file:border-line-strong file:bg-surface file:px-3 file:py-1.5 file:text-sm file:text-ink"
        />
      </div>

      {ready && (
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
            <ul className="max-h-32 overflow-y-auto text-xs text-ink-muted">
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
            <Button
              type="button"
              size="sm"
              disabled={ready.rows.length === 0 || shelf.importRows.isPending}
              onClick={start}
            >
              {shelf.importRows.isPending
                ? t("csv.importing", { done, total: ready.rows.length })
                : t("csv.go", { count: ready.rows.length })}
            </Button>
            <p className="text-xs text-ink-muted">{t("csv.keep")}</p>
          </div>
        </div>
      )}

      {result && (
        <p role="status" className="text-sm text-ink">
          {t("csv.result", { added: result.added, merged: result.merged })}
          {result.matched > 0 && t("csv.matched", { count: result.matched })}
          {result.skipped > 0 && t("csv.skipped", { count: result.skipped })}.
        </p>
      )}
    </div>
  );
}

function Labelled({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
    </div>
  );
}
