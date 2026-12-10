import type request from "supertest";

export function checkoutRequests(api: () => ReturnType<typeof request>, email: string) {
  const carts: string[] = [];
  const address = {
    fullName: "Erika Mustermann",
    line1: "Musterstraße 1",
    postalCode: "10115",
    city: "Berlin",
    country: "DE",
  };
  const input = { email, shippingAddress: address, shippingMethod: "STANDARD" as const };

  /** A guest whose cart holds these books (added through the real cart API). */
  const guestWith = async (lines: [string, number][]) => {
    const res = await api().get("/api/v1/cart").expect(200);
    carts.push((res.body as { id: string }).id);
    const cookie = String(res.headers["set-cookie"]).split(";")[0]!;
    for (const [productId, quantity] of lines) {
      await api()
        .post("/api/v1/cart/items")
        .set("Cookie", cookie)
        .send({ productId, quantity })
        .expect(200);
    }
    return cookie;
  };
  const checkout = (cookie: string | null, body: object = input) => {
    const req = api().post("/api/v1/checkout");
    return (cookie ? req.set("Cookie", cookie) : req).send(body);
  };

  return { address, input, guestWith, checkout, carts };
}
