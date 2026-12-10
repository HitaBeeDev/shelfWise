import { ConflictException } from "@nestjs/common";
import {
  sameAddress,
  SAVED_ADDRESSES_MAX,
  type SavedAddress,
  type SavedAddressInput,
} from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { makeDefault } from "./default-address.js";
import { savedAddressSelect, toAddress } from "./saved-address-row.js";

export const ADDRESSES_FULL = `You have ${SAVED_ADDRESSES_MAX} saved addresses. Delete one first.`;

/**
 * Saving an address already in the book only fills in a missing label; the first one
 * becomes the default. The user row must be locked.
 */
export async function addSavedAddress(
  tx: Prisma.TransactionClient,
  userId: string,
  input: SavedAddressInput,
): Promise<SavedAddress> {
  const rows = await tx.savedAddress.findMany({
    where: { userId },
    select: savedAddressSelect,
  });
  const { label, isDefault, ...address } = input;
  const existing = rows.find((r) => sameAddress(toAddress(r), address));
  if (existing) {
    const row = await tx.savedAddress.update({
      where: { id: existing.id },
      data: { ...(label && !existing.label ? { label } : {}) },
      select: savedAddressSelect,
    });
    if (isDefault && !row.isDefault) return makeDefault(tx, userId, row.id);
    return toAddress(row);
  }
  if (rows.length >= SAVED_ADDRESSES_MAX) throw new ConflictException(ADDRESSES_FULL);
  const first = rows.length === 0;
  if (isDefault && !first) {
    await tx.savedAddress.updateMany({ where: { userId }, data: { isDefault: false } });
  }
  const row = await tx.savedAddress.create({
    data: {
      userId,
      label: label || null,
      fullName: address.fullName,
      line1: address.line1,
      line2: address.line2 || null,
      postalCode: address.postalCode,
      city: address.city,
      country: address.country,
      isDefault: first || isDefault === true,
    },
    select: savedAddressSelect,
  });
  return toAddress(row);
}
