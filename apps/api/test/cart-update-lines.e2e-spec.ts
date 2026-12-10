import { randomUUID } from "node:crypto";

import { type ApiErrorBody, cartSchema } from "@shelfwise/shared";

import { setupCart } from "./cart.fixture.js";
import { cartLineRequests } from "./cart-line-requests.fixture.js";

describe("changing cart lines", () => {
  const fixture = setupCart();
  const { products } = fixture;
  const { api, guest, lineOf } = cartLineRequests(fixture);

  it("PATCH sets the quantity, and explains a quantity above the stock on the field", async () => {
    const g = await guest();
    const added = cartSchema.parse((await g.add(products.few, 1).expect(200)).body);
    const itemId = lineOf(added, products.few).id;
    const patched = cartSchema.parse((await g.patch(itemId, 2).expect(200)).body);
    expect(lineOf(patched, products.few).quantity).toBe(2);
    // A price slipped into the body changes nothing: the line is priced from the book.
    const smuggled = cartSchema.parse(
      (
        await api()
          .patch(`/api/v1/cart/items/${itemId}`)
          .set("Cookie", g.pair)
          .send({ quantity: 2, unitPriceCents: 1, lineTotalCents: 2, subtotalCents: 2 })
          .expect(200)
      ).body,
    );
    expect(lineOf(smuggled, products.few)).toMatchObject({
      unitPriceCents: 1299,
      lineTotalCents: 2 * 1299,
    });
    expect(smuggled.subtotalCents).toBe(2 * 1299);
    const tooMany = await g.patch(itemId, 3).expect(409);
    expect((tooMany.body as ApiErrorBody).details).toEqual({
      fieldErrors: { quantity: ["Only 2 left in stock."] },
    });
    expect(lineOf(await g.read(), products.few).quantity).toBe(2); // unchanged
    await g.patch(itemId, 0).expect(400);
    await g.patch(randomUUID(), 1).expect(404);
    await g.patch("nope", 1).expect(404);
  });

  it("warns about a changed price until the line is changed", async () => {
    const g = await guest();
    const cart = cartSchema.parse((await g.add(products.plenty, 1).expect(200)).body);
    await fixture.prisma.product.update({
      where: { id: products.plenty },
      data: { priceCents: 1399 },
    });
    const line = lineOf(await g.read(), products.plenty);
    expect(line).toMatchObject({
      unitPriceCents: 1399,
      notice: "PRICE_CHANGED",
      previousUnitPriceCents: 1299,
    });
    const patched = cartSchema.parse(
      (await g.patch(lineOf(cart, products.plenty).id, 2).expect(200)).body,
    );
    expect(lineOf(patched, products.plenty)).toMatchObject({
      notice: null,
      previousUnitPriceCents: null,
      lineTotalCents: 2 * 1399,
    });
  });

  it("keeps the 'quantity reduced' warning across reads until the line is changed", async () => {
    const g = await guest();
    const cart = cartSchema.parse((await g.add(products.plenty, 6).expect(200)).body);
    await fixture.prisma.product.update({ where: { id: products.plenty }, data: { stock: 4 } });
    for (let read = 0; read < 2; read++) {
      expect(lineOf(await g.read(), products.plenty)).toMatchObject({
        quantity: 4,
        notice: "QUANTITY_REDUCED",
      });
    }
    const patched = cartSchema.parse(
      (await g.patch(lineOf(cart, products.plenty).id, 3).expect(200)).body,
    );
    expect(lineOf(patched, products.plenty).notice).toBeNull();
  });

  it("bumps the cart's last use on every change", async () => {
    const g = await guest();
    const cart = await g.read();
    await fixture.prisma.cart.update({
      where: { id: cart.id },
      data: { updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) },
      select: { id: true },
    });
    await g.add(products.plenty, 1).expect(200);
    const { updatedAt } = await fixture.prisma.cart.findUniqueOrThrow({ where: { id: cart.id } });
    expect(Date.now() - updatedAt.getTime()).toBeLessThan(60_000);
  });
});
