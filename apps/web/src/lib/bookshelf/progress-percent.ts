import { type ShelfEntry } from "@shelfwise/shared";

/** Pages read as a whole percent, when both are known. */
export function progressPercent(entry: Pick<ShelfEntry, "currentPage" | "pages">): number | null {
  if (entry.currentPage === null || !entry.pages) return null;
  return Math.min(100, Math.round((entry.currentPage / entry.pages) * 100));
}
