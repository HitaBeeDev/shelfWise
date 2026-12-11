import type { ShelfEntry } from "@shelfwise/shared";

export const entry = (over: Partial<ShelfEntry>): ShelfEntry => ({
  id: "e",
  status: null,
  book: null,
  inShop: false,
  title: "T",
  author: "A",
  isbn: null,
  pages: null,
  owned: false,
  bought: false,
  startedOn: null,
  finishedOn: null,
  currentPage: null,
  rating: null,
  notes: null,
  tags: [],
  addedAt: "2026-01-02T10:00:00.000Z",
  updatedAt: "2026-01-02T10:00:00.000Z",
  ...over,
});
