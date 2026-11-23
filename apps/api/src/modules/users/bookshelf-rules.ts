import { SHELF_TAGS_PER_BOOK, type ShelfStatus } from "@shelfwise/shared";

/*
 * ★ Bookshelf rules (CHECKLIST 25.6), pure so they're tested without a database.
 */

/** The fields the rules look at and change. Dates are `YYYY-MM-DD`. */
export interface Progress {
  status: ShelfStatus | null;
  startedOn: string | null;
  finishedOn: string | null;
  currentPage: number | null;
}

/**
 * What a status change fills in, unless the same request says otherwise (`given`):
 * Reading → started today if not set, no finish date (a re-read starts over);
 * Read → finished today if not set, and on the last page when the pages are known.
 * Want to read and "no status" keep the dates (the history stays). Buying never comes
 * here: orders don't touch the shelf.
 */
export function applyStatus(
  before: Progress,
  change: Partial<Progress>,
  today: string,
  pages: number | null,
): Progress {
  const next: Progress = { ...before, ...definedOnly(change) };
  if (change.status === undefined || change.status === before.status) return next;
  if (change.status === "READING") {
    if (change.startedOn === undefined && !before.startedOn) next.startedOn = today;
    if (change.finishedOn === undefined) next.finishedOn = null;
    if (change.startedOn === undefined && before.status === "READ") next.startedOn = today;
    if (change.currentPage === undefined && before.status === "READ") next.currentPage = 0;
  }
  if (change.status === "READ") {
    if (change.finishedOn === undefined && !before.finishedOn) next.finishedOn = today;
    if (change.currentPage === undefined && pages !== null) next.currentPage = pages;
  }
  return next;
}

function definedOnly<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

/** A problem with the combined result, for a 400; null when fine. */
export function progressProblem(
  p: Progress,
  pages: number | null,
  latestDay: string,
): string | null {
  if (p.startedOn && p.finishedOn && p.startedOn > p.finishedOn) {
    return "The finish date is before the start date.";
  }
  if ((p.startedOn ?? "") > latestDay || (p.finishedOn ?? "") > latestDay) {
    return "That date is in the future.";
  }
  if (p.currentPage !== null && pages !== null && p.currentPage > pages) {
    return `This edition has ${pages} pages.`;
  }
  return null;
}

/** Fields an import may bring for a book that's already on the shelf. */
export interface Mergeable {
  status: ShelfStatus | null;
  owned: boolean;
  startedOn: string | null;
  finishedOn: string | null;
  rating: number | null;
  notes: string | null;
  tags: string[];
}

/**
 * An import never overwrites what the reader set on the shelf: it fills empty fields,
 * adds tags (up to the per-book limit) and can turn "owned" on. Dates come as a pair
 * only when both are empty, so they can't end up out of order.
 */
export function mergeImport(current: Mergeable, row: Mergeable): Partial<Mergeable> {
  const change: Partial<Mergeable> = {};
  if (current.status === null && row.status !== null) change.status = row.status;
  if (!current.owned && row.owned) change.owned = true;
  if (current.startedOn === null && current.finishedOn === null) {
    if (row.startedOn !== null) change.startedOn = row.startedOn;
    if (row.finishedOn !== null) change.finishedOn = row.finishedOn;
  }
  if (current.rating === null && row.rating !== null) change.rating = row.rating;
  if (current.notes === null && row.notes) change.notes = row.notes;
  const tags = [...new Set([...current.tags, ...row.tags])].slice(0, SHELF_TAGS_PER_BOOK);
  if (tags.length !== current.tags.length) change.tags = tags;
  return change;
}

/** Same book from elsewhere: same ISBN, or same title and author ignoring case and spaces. */
export function outsideKey(title: string, author: string): string {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  return `${norm(title)}\u0000${norm(author)}`;
}
