import { type Cart } from "@shelfwise/shared";
import request from "supertest";

import type { CartFixture } from "./cart.fixture.js";

export function cartLineRequests(fixture: CartFixture) {
  const { products, getCart } = fixture;

  const api = () => request(fixture.app.getHttpServer());
  /** A fresh guest: its cookie, and helpers bound to it. */
  const guest = async () => {
    const { pair } = await getCart();
    const send = (method: "post" | "patch" | "delete", path: string, body?: object) => {
      const req = api()[method](`/api/v1/cart${path}`).set("Cookie", pair!);
      return body ? req.send(body) : req;
    };
    return {
      pair: pair!,
      add: (productId: string, quantity?: number, extra: object = {}) =>
        send("post", "/items", {
          productId,
          ...(quantity === undefined ? {} : { quantity }),
          ...extra,
        }),
      patch: (itemId: string, quantity: number) => send("patch", `/items/${itemId}`, { quantity }),
      remove: (itemId: string) => send("delete", `/items/${itemId}`),
      read: async () => (await getCart(pair)).cart,
    };
  };
  const lineOf = (cart: Cart, productId: string) =>
    cart.items.find((i) => i.product.id === productId)!;

  beforeEach(async () => {
    await fixture.prisma.product.update({
      where: { id: products.plenty },
      data: { stock: 10, priceCents: 1299, isActive: true },
    });
    await fixture.prisma.product.update({
      where: { id: products.few },
      data: { stock: 2, priceCents: 1299 },
    });
  });

  return { api, guest, lineOf };
}
