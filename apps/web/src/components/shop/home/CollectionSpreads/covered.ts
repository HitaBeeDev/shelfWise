import type { ProductSummary } from "@shelfwise/shared";

export const covered = (b: ProductSummary) => b.coverId !== null || b.coverUrl !== null;
