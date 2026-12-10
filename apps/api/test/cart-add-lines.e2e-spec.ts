import { randomUUID } from "node:crypto";

import { type ApiErrorBody, cartSchema } from "@shelfwise/shared";

import { CartStore } from "../src/modules/cart/cart-store.service.js";
import { setupCart } from "./cart.fixture.js";
import { cartLineRequests } from "./cart-line-requests.fixture.js";

describe("adding cart lines", () => {
  const fixture = setupCart();
  const { createdCarts, products } = fixture;
  const { api, guest, lineOf } = cartLineRequests(fixture);

  it("POST adds a book (default 1), raises the quantity when added again, caps it by stock", async () => {
    const g = await guest();
    const first = cartSchema.parse((await g.add(products.plenty).expect(200)).body);
    expect(lineOf(first, products.plenty).quantity).toBe(1);
    const again = cartSchema.parse((await g.add(products.plenty, 3).expect(200)).body);
    expect(again.items).toHaveLength(1);
    expect(lineOf(again, products.plenty).quantity).toBe(4);
    const capped = cartSchema.parse((await g.add(products.plenty, 99).expect(200)).body);
    expect(lineOf(capped, products.plenty).quantity).toBe(10); // stock
    expect(capped.subtotalCents).toBe(10 * 1299);
  });

  it("POST gives a cookieless guest a cart and a cookie in the same response", async () => {
    const res = await api()
      .post("/api/v1/cart/items")
      .send({ productId: products.plenty, quantity: 2 })
      .expect(200);
    const cart = cartSchema.parse(res.body);
    createdCarts.push(cart.id);
    expect(cart.itemCount).toBe(2);
    expect(String(res.headers["set-cookie"])).toMatch(/^sw_cart=/);
  });

  it("POST for a book it can't sell creates no cart for a cookieless guest", async () => {
    // Not a count of all guest carts: other test files create some at the same time.
    const resolve = vi.spyOn(fixture.app.get(CartStore), "resolve");
    try {
      const unknown = await api()
        .post("/api/v1/cart/items")
        .send({ productId: randomUUID() })
        .expect(404);
      const gone = await api()
        .post("/api/v1/cart/items")
        .send({ productId: products.gone })
        .expect(404);
      expect(resolve).not.toHaveBeenCalled(); // no cart looked up or created
      expect(unknown.headers["set-cookie"]).toBeUndefined();
      expect(gone.headers["set-cookie"]).toBeUndefined();
    } finally {
      resolve.mockRestore();
    }
  });

  it("POST ignores a price sent by the client and refuses books it can't sell", async () => {
    const g = await guest();
    const cart = cartSchema.parse(
      (await g.add(products.plenty, 1, { priceCents: 1, unitPriceCents: 1 }).expect(200)).body,
    );
    expect(lineOf(cart, products.plenty).unitPriceCents).toBe(1299);
    await g.add(randomUUID()).expect(404);
    await g.add("not-a-uuid").expect(404); // ids are opaque strings in the contract
    await g.add(products.gone).expect(404); // deactivated
    await fixture.prisma.product.update({ where: { id: products.few }, data: { stock: 0 } });
    const soldOut = await g.add(products.few).expect(409);
    expect((soldOut.body as ApiErrorBody).message).toBe("This book is sold out.");
    await g.add(products.plenty, 0).expect(400);
    await g.add(products.plenty, 100).expect(400); // over MAX_CART_LINE_QUANTITY
  });

  it("counts every add when two tabs add the same book at the same moment", async () => {
    const g = await guest();
    await Promise.all(Array.from({ length: 5 }, () => g.add(products.plenty, 1).expect(200)));
    expect(lineOf(await g.read(), products.plenty).quantity).toBe(5);
  });
});
