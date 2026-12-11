import type { ProductSummary } from "@shelfwise/shared";

export type CoverState = "on" | "in" | "out" | "off";

export type Direction = "next" | "prev";

export type DiscoverySource = "personal" | "curated";

export interface Feature {
  book: ProductSummary;
  line: string | null;
}
