import type { ProductSummary } from "@shelfwise/shared";

import { covered } from "./covered";

export function distinct(items: ProductSummary[]): ProductSummary[] {
  const seen = new Set<string>();
  const unique = items.filter((b) => !seen.has(b.workId) && seen.add(b.workId));
  return [...unique.filter(covered), ...unique.filter((b) => !covered(b))];
}
