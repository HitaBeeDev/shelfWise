import type { Cart } from "@shelfwise/shared";

import { PRODUCTS } from "@/mocks/data/catalog";
import { toSummary } from "@/mocks/handlers/catalog";

export const product = PRODUCTS[0];

if (!product) throw new Error("fixtures needed");

export const validCart: Cart = {
  id: "crt_1",
  items: [
    {
      id: "cit_1",
      product: toSummary(product),
      quantity: 2,
      unitPriceCents: product.priceCents,
      lineTotalCents: product.priceCents * 2,
      notice: null,
      previousUnitPriceCents: null,
      gift: null,
    },
  ],
  itemCount: 2,
  subtotalCents: product.priceCents * 2,
  saved: [],
};
