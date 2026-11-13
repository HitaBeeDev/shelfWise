import type { Prisma } from "../../generated/prisma/client.js";
import { reservedQuantities } from "./reservation.js";

/**
 * Puts an order's copies back on the shelf, in book-id order (like the reservation, so
 * concurrent writers can't deadlock). Call only under the order's row lock, together
 * with the status change that makes it happen once. Returns the books whose stock changed:
 * their slugs for the cache refresh, their ids for the low-stock check (re-arms alerts).
 */
export async function restockOrder(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<{ id: string; slug: string }[]> {
  const lines = await tx.orderItem.findMany({
    where: { orderId },
    select: { productId: true, quantity: true },
  });
  const books: { id: string; slug: string }[] = [];
  for (const { productId, quantity } of reservedQuantities(lines)) {
    const [row] = await tx.$queryRaw<{ slug: string }[]>`
      UPDATE products SET stock = stock + ${quantity}, updated_at = now()
      WHERE id = ${productId}::uuid RETURNING slug`;
    if (row) books.push({ id: productId, slug: row.slug });
  }
  return books;
}
