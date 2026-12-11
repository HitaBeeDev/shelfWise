import type { ProductSummary } from "@shelfwise/shared";

export const book = (id: string, extra: Partial<ProductSummary> = {}) =>
  ({
    id,
    workId: `work-${id}`,
    slug: id,
    title: `Title ${id}`,
    authorNames: "A",
    stock: 1,
    ...extra,
  }) as ProductSummary;
