import type { SavedAddress } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { savedAddressSelect as select, toAddress } from "./saved-address-row.js";

type Tx = Prisma.TransactionClient;

/**
 * Exactly one default while any address exists, backed by a partial unique index: the old
 * default steps down before the new one takes over.
 */
export async function makeDefault(tx: Tx, userId: string, id: string): Promise<SavedAddress> {
  await tx.savedAddress.updateMany({
    where: { userId, isDefault: true, NOT: { id } },
    data: { isDefault: false },
  });
  return toAddress(
    await tx.savedAddress.update({ where: { id }, data: { isDefault: true }, select }),
  );
}

/** After the default is deleted, the newest remaining address takes over. */
export async function handDefaultToNewest(tx: Tx, userId: string): Promise<void> {
  const next = await tx.savedAddress.findFirst({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: { id: true },
  });
  if (!next) return;
  await tx.savedAddress.update({
    where: { id: next.id },
    data: { isDefault: true },
    select: { id: true },
  });
}
