import { API_PREFIX } from "@shelfwise/shared";

/** Per request, generous for a loaded CI machine; Redis waits made it 3 s and more. */
const MAX_MS = 1_500;

import { setup } from "./redis-down.fixture.js";

describe("Redis down (database only) · guest checkout", () => {
  const { api, timed, bookId, tag } = setup();

  it("★ cart and checkout work: a guest adds a book and gets a payment to confirm", async () => {
    const cart = await api().get(`${API_PREFIX}/cart`).expect(200);
    const cookie = String(cart.headers["set-cookie"]).split(";")[0]!;
    const [added, addMs] = await timed(() =>
      api()
        .post(`${API_PREFIX}/cart/items`)
        .set("Cookie", cookie)
        .send({ productId: bookId, quantity: 1 }),
    );
    expect(added.status).toBe(200);
    expect(addMs).toBeLessThan(MAX_MS);

    const [checkout, checkoutMs] = await timed(() =>
      api()
        .post(`${API_PREFIX}/checkout`)
        .set("Cookie", cookie)
        .send({
          email: `rd-${tag}@example.com`,
          shippingMethod: "STANDARD",
          shippingAddress: {
            fullName: "Erika Mustermann",
            line1: "Musterstraße 1",
            postalCode: "10115",
            city: "Berlin",
            country: "DE",
          },
        }),
    );
    expect(checkout.status).toBe(201);
    expect(checkoutMs).toBeLessThan(MAX_MS);
    expect(checkout.body).toMatchObject({ clientSecret: expect.any(String) as string });
  });
});
