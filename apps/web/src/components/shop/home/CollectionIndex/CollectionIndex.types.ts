import type { Collection, ProductSummary } from "@shelfwise/shared";

export interface IndexEntry {
  slug: string;
  kind: Collection["kind"];
  title: string;
  description: string | null;
  href: string;
  count: number;
  books: ProductSummary[];
}
