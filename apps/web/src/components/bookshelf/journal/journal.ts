import type { ShelfEntry, ShelfStatus } from "@shelfwise/shared";

import { type ShelfFilter } from "@/lib/bookshelf";

/*
 * ★ The reading journal's pure rules: the year's challenge, the segmented bar, how each
 * shelf is ordered and set. Everything comes from the reader's real records.
 */

/** A shelf the navigator can show: a status, no status, everything, or the history. */
export type JournalView = ShelfFilter | "HISTORY";

/** One segment per book up to this goal; above it, each segment stands for several. */
export const SEGMENTS_MAX = 24;
/** Segments for larger goals (a readable bar, whatever the target). */
export const SEGMENTS_LARGE = 20;

export interface Challenge {
  read: number;
  target: number;
  /** Real, and may pass 100 when the reader goes beyond their goal. */
  percent: number;
  remaining: number;
  beyond: number;
  segments: number;
  filled: number;
}

/** The challenge from the books read this year and the saved goal. */
export function challenge(read: number, target: number): Challenge {
  const segments = target <= SEGMENTS_MAX ? target : SEGMENTS_LARGE;
  return {
    read,
    target,
    percent: Math.round((read / target) * 100),
    remaining: Math.max(0, target - read),
    beyond: Math.max(0, read - target),
    segments,
    filled: Math.min(segments, Math.floor((read / target) * segments)),
  };
}

const day = (d: string | null) => d ?? "";

/**
 * How a shelf reads: Read by finish date (newest first, undated last), Reading by when it
 * began, Want to read by when it was added; the rest as the API sends them (most
 * recently changed first). A new array; ties keep the API's order.
 */
export function orderFor(entries: readonly ShelfEntry[], view: ShelfFilter): ShelfEntry[] {
  if (view === "READ") {
    return entries.toSorted((a, b) => {
      if (!a.finishedOn !== !b.finishedOn) return a.finishedOn ? -1 : 1;
      return day(b.finishedOn).localeCompare(day(a.finishedOn));
    });
  }
  if (view === "READING") {
    return entries.toSorted((a, b) => day(b.startedOn).localeCompare(day(a.startedOn)));
  }
  if (view === "WANT_TO_READ") {
    return entries.toSorted((a, b) => b.addedAt.localeCompare(a.addedAt));
  }
  return [...entries];
}

export type JournalComposition = "feature" | "gallery" | "compact";

/**
 * How a shelf is set: books being read are features (cover large beside the page
 * they're on) while there are up to four; otherwise one or two are features, three or
 * four a spacious gallery, five or more the compact grid.
 */
export function compositionOf(view: ShelfFilter, count: number): JournalComposition {
  if (view === "READING" && count <= 4) return "feature";
  return count <= 2 ? "feature" : count <= 4 ? "gallery" : "compact";
}

/** The status a book shows, for the status menu ("No status" is null). */
export const STATUS_CHOICES: (ShelfStatus | null)[] = ["WANT_TO_READ", "READING", "READ", null];
