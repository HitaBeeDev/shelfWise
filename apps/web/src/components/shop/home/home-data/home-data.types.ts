import type { ProductSummary } from "@shelfwise/shared";

/* All real catalog data; nothing is written for the page. */

export interface Pick {
  book: ProductSummary;
  note: string;
}
