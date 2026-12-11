import type { ProductSummary, ShelfStatus } from "@shelfwise/shared";

export interface ShelfBook {
  /** Stable across both sources, so a book moving from wishlist to shelf keeps its slot. */
  key: string;
  title: string;
  authorNames: string;
  /** Null for a book the reader added from elsewhere. */
  book: ProductSummary | null;
  source: "wishlist" | "shelf";
  status: ShelfStatus | null;
  addedAt: string;
}
