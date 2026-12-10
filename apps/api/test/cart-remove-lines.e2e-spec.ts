import { cartSchema } from "@shelfwise/shared";

import { setupCart } from "./cart.fixture.js";
import { cartLineRequests } from "./cart-line-requests.fixture.js";

describe("removing and isolating cart lines", () => {
  const fixture = setupCart();
  const { products } = fixture;
  const { guest, lineOf } = cartLineRequests(fixture);

  it("DELETE removes a line; deleting it again is a 404", async () => {
    const g = await guest();
    await g.add(products.plenty, 2).expect(200);
    const cart = cartSchema.parse((await g.add(products.few, 1).expect(200)).body);
    const after = cartSchema.parse(
      (await g.remove(lineOf(cart, products.plenty).id).expect(200)).body,
    );
    expect(after.items.map((i) => i.product.id)).toEqual([products.few]);
    await g.remove(lineOf(cart, products.plenty).id).expect(404);
  });

  it("never touches another cart's line, whatever the id", async () => {
    const alice = await guest();
    const bob = await guest();
    const cart = cartSchema.parse((await alice.add(products.plenty, 2).expect(200)).body);
    const aliceItem = lineOf(cart, products.plenty).id;
    await bob.patch(aliceItem, 5).expect(404);
    await bob.remove(aliceItem).expect(404);
    expect(lineOf(await alice.read(), products.plenty).quantity).toBe(2);
  });
});
