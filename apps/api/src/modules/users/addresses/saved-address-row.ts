import type { Address, SavedAddress } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";

export const savedAddressSelect = {
  id: true,
  label: true,
  fullName: true,
  line1: true,
  line2: true,
  postalCode: true,
  city: true,
  country: true,
  isDefault: true,
} satisfies Prisma.SavedAddressSelect;

type Row = Prisma.SavedAddressGetPayload<{ select: typeof savedAddressSelect }>;

export const toAddress = (row: Row): SavedAddress => ({
  id: row.id,
  label: row.label,
  fullName: row.fullName,
  line1: row.line1,
  ...(row.line2 ? { line2: row.line2 } : {}),
  postalCode: row.postalCode,
  city: row.city,
  country: row.country as Address["country"],
  isDefault: row.isDefault,
});
