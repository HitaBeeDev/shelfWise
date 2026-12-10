import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import { DEMO_ORDER_NUMBER, type DemoOrder } from "./demo-history.ts";

export async function seedOrders(
  prisma: PrismaClient,
  orders: readonly DemoOrder[],
  userIds: readonly string[],
  productIds: ReadonlyMap<string, string>,
) {
  const numbers = new Set(orders.map((order) => order.number));
  const stale = (await prisma.order.findMany({ select: { id: true, number: true } })).filter(
    (order) => DEMO_ORDER_NUMBER.test(order.number) && !numbers.has(order.number),
  );
  await prisma.order.deleteMany({ where: { id: { in: stale.map((order) => order.id) } } });

  for (const order of orders) {
    const data = {
      userId: order.customer === null ? null : userIds[order.customer]!,
      email: order.email,
      status: order.status,
      subtotalCents: order.subtotalCents,
      shippingCents: order.shippingCents,
      vatCents: order.vatCents,
      totalCents: order.totalCents,
      currency: "EUR",
      shippingAddress: order.shippingAddress,
      createdAt: order.createdAt,
    };
    const items = order.items.map(({ isbn, ...item }) => ({
      ...item,
      isbn,
      productId: productIds.get(isbn) ?? null,
    }));
    const signature = (
      lines: readonly { isbn: string; quantity: number; unitPriceCents: number }[],
    ) =>
      lines
        .map((line) => `${line.isbn}x${line.quantity}@${line.unitPriceCents}`)
        .sort()
        .join(",");
    await prisma.$transaction(async (tx) => {
      const row = await tx.order.upsert({
        where: { number: order.number },
        create: { ...data, number: order.number },
        update: data,
        include: { items: { select: { isbn: true, quantity: true, unitPriceCents: true } } },
      });
      // Rewrite the lines only when they changed, so a rerun keeps their ids too.
      if (signature(row.items) === signature(items)) return;
      await tx.orderItem.deleteMany({ where: { orderId: row.id } });
      await tx.orderItem.createMany({ data: items.map((item) => ({ ...item, orderId: row.id })) });
    });
  }
  return stale.length;
}
