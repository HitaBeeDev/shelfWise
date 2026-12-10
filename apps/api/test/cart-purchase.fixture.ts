import { randomUUID } from "node:crypto";

import type { CartFixture } from "./cart.fixture.js";
import { testOrderNumber } from "./setup/order-number.js";

export function purchaseFixtures(fixture: CartFixture, orderIds: string[]) {
  const { getCart, tag } = fixture;

  /** A PENDING order placed from `cartId`, as checkout does. */
  const orderFrom = async (cartId: string, lines: [string, number][], userIdOf?: string) => {
    const order = await fixture.prisma.order.create({
      data: {
        number: testOrderNumber(randomUUID()),
        email: `cart-${tag}@example.test`,
        userId: userIdOf ?? null,
        subtotalCents: 0,
        shippingCents: 0,
        vatCents: 0,
        totalCents: 0,
        shippingAddress: {},
        cartId,
        items: {
          create: lines.map(([productId, quantity]) => ({
            productId,
            quantity,
            title: "T",
            authorNames: "A",
            format: "PAPERBACK" as const,
            isbn: "9780000000000",
            unitPriceCents: 1299,
            vatRateBps: 700,
          })),
        },
      },
      select: { id: true },
    });
    orderIds.push(order.id);
    return order.id;
  };
  const quantities = async (cartId: string) =>
    Object.fromEntries(
      (
        await fixture.prisma.cartItem.findMany({
          where: { cartId },
          select: { productId: true, quantity: true },
        })
      ).map((l) => [l.productId, l.quantity]),
    );
  const cartWith = async (lines: [string, number][]) => {
    const { cart } = await getCart();
    await fixture.prisma.cartItem.createMany({
      data: lines.map(([productId, quantity]) => ({ cartId: cart.id, productId, quantity })),
    });
    return cart.id;
  };

  return { orderFrom, quantities, cartWith };
}
