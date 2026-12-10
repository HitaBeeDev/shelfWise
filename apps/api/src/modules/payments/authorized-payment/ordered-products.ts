import { Prisma } from "../../../generated/prisma/client.js";

/** The order's lines and their books, the book rows locked in id order so orders can't deadlock. */
export async function lockOrderedProducts(tx: Prisma.TransactionClient, orderId: string) {
  const lines = await tx.orderItem.findMany({
    where: { orderId },
    select: { productId: true, quantity: true },
  });
  const ids = [...new Set(lines.flatMap((l) => (l.productId ? [l.productId] : [])))].sort();
  const products =
    ids.length === 0
      ? []
      : await tx.$queryRaw<{ id: string; slug: string; stock: number; isActive: boolean }[]>`
          SELECT id::text, slug, stock, is_active AS "isActive" FROM products
          WHERE id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})
          ORDER BY id FOR UPDATE`;
  return { lines, products };
}
