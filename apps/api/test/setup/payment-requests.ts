import { checkoutResponseSchema } from "@shelfwise/shared";
import Stripe from "stripe";
import type request from "supertest";

type Api = () => ReturnType<typeof request>;

export function checkoutGuest(api: Api, email: string, carts: string[]) {
  return async (lines: [string, number][]) => {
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
    const checkout = await api()
      .post("/api/v1/checkout")
      .set("Cookie", cookie)
      .send({
        email,
        shippingMethod: "STANDARD",
        shippingAddress: { fullName: "E M", line1: "Str. 1", postalCode: "10115", city: "Berlin" },
      })
      .expect(201);
    const body = checkoutResponseSchema.parse(checkout.body);
    return { orderId: body.orderId, total: body.totals.totalCents, cookie };
  };
}

export function sendStripeEvent(api: Api, secret: string, event: object) {
  const payload = JSON.stringify(event);
  return api()
    .post("/api/v1/payments/webhook")
    .set("Content-Type", "application/json")
    .set("Stripe-Signature", Stripe.webhooks.generateTestHeaderString({ payload, secret }))
    .send(payload);
}
