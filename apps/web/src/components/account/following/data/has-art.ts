import type { ProductSummary } from "@shelfwise/shared";

export const hasArt = (b: Pick<ProductSummary, "coverId" | "coverUrl">) =>
  !!(b.coverUrl ?? b.coverId);
