import type { Prisma } from "../../generated/prisma/client.js";
import { reservedQuantities } from "./reservation.js";

/**
 * Puts an order's copies back on the shelf, in book-id order (like the reservation, so
 * concurrent writers can't deadlock). Call only under the order's row lock, together
 * with the status change that makes it happen once. Returns the slugs whose stock changed,
 * for the cache refresh.
 */
export async function restockOrder(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<string[]> {
  const lines = await tx.orderItem.findMany({
    where: { orderId },
    select: { productId: true, quantity: true },
  });
  const slugs: string[] = [];
  for (const { productId, quantity } of reservedQuantities(lines)) {
    const [row] = await tx.$queryRaw<{ slug: string }[]>`
      UPDATE products SET stock = stock + ${quantity}, updated_at = now()
      WHERE id = ${productId}::uuid RETURNING slug`;
    if (row) slugs.push(row.slug);
  }
  return slugs;
}
