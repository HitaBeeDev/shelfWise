import type { WishlistList } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { entryFormats } from "../../products/best-format.js";
import { summarySelect, toSummary } from "../../products/product-summary.js";

const siblingSelect = {
  ...summarySelect,
  isbn: true,
  outOfPrint: true,
} satisfies Prisma.ProductSelect;

/** Withdrawn books stay stored (they may come back) but aren't listed. */
export const listSelect = {
  id: true,
  name: true,
  isDefault: true,
  shareToken: true,
  notify: true,
  items: {
    where: { product: { isActive: true } },
    orderBy: [{ addedAt: "desc" }, { productId: "asc" }],
    select: {
      productId: true,
      addedAt: true,
      note: true,
      anyFormat: true,
      product: {
        select: {
          ...summarySelect,
          work: { select: { editions: { where: { isActive: true }, select: siblingSelect } } },
        },
      },
    },
  },
} satisfies Prisma.WishlistSelect;

type ListRow = Prisma.WishlistGetPayload<{ select: typeof listSelect }>;
type ItemRow = ListRow["items"][number];

function toEntry(item: ItemRow): WishlistList["items"][number] {
  const { work, ...saved } = item.product;
  const entry = { productId: item.productId, addedAt: item.addedAt.toISOString(), note: item.note };
  if (!item.anyFormat) {
    return { ...entry, anyFormat: false, book: toSummary(saved), formats: [] };
  }
  const { shown: best, options } = entryFormats(saved, work.editions, true);
  return {
    ...entry,
    anyFormat: true,
    book: toSummary(best),
    formats: options.map((e) => {
      const summary = toSummary(e);
      return {
        id: summary.id,
        slug: summary.slug,
        isbn: e.isbn,
        format: summary.format,
        language: summary.language,
        priceCents: summary.priceCents,
        stock: summary.stock,
        outOfPrint: e.outOfPrint,
      };
    }),
  };
}

export const toList = (row: ListRow): WishlistList => ({
  id: row.id,
  name: row.name,
  isDefault: row.isDefault,
  shareToken: row.shareToken,
  notify: row.notify,
  items: row.items.map(toEntry),
});
