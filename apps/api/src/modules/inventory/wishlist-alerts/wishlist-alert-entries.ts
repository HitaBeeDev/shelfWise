import type { Prisma } from "../../../generated/prisma/client.js";

const formatFields = {
  id: true,
  slug: true,
  title: true,
  authorNames: true,
  stock: true,
  priceCents: true,
  format: true,
  language: true,
} satisfies Prisma.ProductSelect;

export const entrySelect = {
  wishlistId: true,
  productId: true,
  anyFormat: true,
  awaitingRestock: true,
  lastPriceCents: true,
  wishlist: { select: { userId: true, name: true, notify: true } },
  product: {
    select: {
      ...formatFields,
      isActive: true,
      workId: true,
      work: { select: { editions: { where: { isActive: true }, select: formatFields } } },
    },
  },
} satisfies Prisma.WishlistItemSelect;

export type AlertEntry = Prisma.WishlistItemGetPayload<{ select: typeof entrySelect }>;
