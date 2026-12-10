import { savedMethodLabel, type SavedPaymentMethod } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";

/** What a PSP shows back of a saved method; never the number or CVC. */
export const savedMethodSelect = {
  id: true,
  type: true,
  brand: true,
  last4: true,
  expMonth: true,
  expYear: true,
  holder: true,
  createdAt: true,
} satisfies Prisma.SavedPaymentMethodSelect;
type Row = Prisma.SavedPaymentMethodGetPayload<{ select: typeof savedMethodSelect }>;

export const toMethod = (row: Row): SavedPaymentMethod => {
  const type = row.type as SavedPaymentMethod["type"];
  return {
    id: row.id,
    type,
    brand: row.brand,
    last4: row.last4,
    expMonth: row.expMonth,
    expYear: row.expYear,
    holder: row.holder,
    label: savedMethodLabel({ type, brand: row.brand, last4: row.last4 }),
    createdAt: row.createdAt.toISOString(),
  };
};
