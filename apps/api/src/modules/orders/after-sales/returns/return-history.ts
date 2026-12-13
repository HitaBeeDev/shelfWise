import type { ReturnStatus } from "@shelfwise/shared";

import type { Prisma } from "../../../../generated/prisma/client.js";
import type { ReturnedItem } from "./return-lines.js";

type Tx = Prisma.TransactionClient;

/** Moves a return on and records the step in its history. */
export async function appendReturnStatus(tx: Tx, id: string, status: ReturnStatus): Promise<void> {
  const row = await tx.returnRequest.findUniqueOrThrow({
    where: { id },
    select: { history: true },
  });
  await tx.returnRequest.update({
    where: { id },
    data: {
      status,
      history: [...(row.history as object[]), { status, at: new Date().toISOString() }],
    },
    select: { id: true },
  });
}

/** Puts returned copies back on the shelf; the slugs whose stock changed. */
export async function restockReturnedItems(tx: Tx, items: ReturnedItem[]): Promise<string[]> {
  const lines = await tx.orderItem.findMany({
    // A demo order never took any copies.
    where: { id: { in: items.map((i) => i.itemId) }, order: { isDemo: false } },
    select: { id: true, productId: true },
  });
  const slugs: string[] = [];
  for (const item of [...items].sort((a, b) => a.itemId.localeCompare(b.itemId))) {
    const productId = lines.find((l) => l.id === item.itemId)?.productId;
    if (!productId) continue;
    const [row] = await tx.$queryRaw<{ slug: string }[]>`
      UPDATE products SET stock = stock + ${item.quantity}, updated_at = now()
      WHERE id = ${productId}::uuid RETURNING slug`;
    if (row) slugs.push(row.slug);
  }
  return slugs;
}
