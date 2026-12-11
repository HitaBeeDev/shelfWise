import { type ShelfFilter } from "@/lib/bookshelf/bookshelf.types";

export type JournalComposition = "feature" | "gallery" | "compact";

/**
 */
export function compositionOf(view: ShelfFilter, count: number): JournalComposition {
  if (view === "READING" && count <= 4) return "feature";
  return count <= 2 ? "feature" : count <= 4 ? "gallery" : "compact";
}
