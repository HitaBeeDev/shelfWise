import { checkoutResponseSchema } from "@shelfwise/shared";
import request from "supertest";

import { sendStripeEvent } from "./setup/payment-requests.js";

export function orderStatusRequests(
  api: () => ReturnType<typeof request>,
  getSignedInUser: () => string | null,
  options: {
    carts: string[];
    book: string;
    email: string;
    tag: string;
    eventIds: string[];
    secret: string;
  },
) {
  const { carts, book, email, tag, eventIds, secret } = options;
  const withCookie = <T extends request.Test>(req: T, cookie?: string) =>
    cookie ? req.set("Cookie", cookie) : req;

  /** Adds the book and checks out; returns the order number and the cookie used (if any). */
  const checkout = async (cookie?: string) => {
    let jar = cookie;
    if (!getSignedInUser() && !jar) {
      const res = await api().get("/api/v1/cart").expect(200);
      carts.push((res.body as { id: string }).id);
      jar = String(res.headers["set-cookie"]).split(";")[0]!;
    }
    await withCookie(api().post("/api/v1/cart/items"), jar).send({ productId: book }).expect(200);
    const body = checkoutResponseSchema.parse(
      (
        await withCookie(api().post("/api/v1/checkout"), jar)
          .send({
            email,
            shippingMethod: "STANDARD",
            shippingAddress: {
              fullName: "E M",
              line1: "Str. 1",
              postalCode: "10115",
              city: "Berlin",
            },
          })
          .expect(201)
      ).body,
    );
    return { number: body.orderNumber, orderId: body.orderId, cookie: jar };
  };
  const statusOf = (number: string, cookie?: string, query = "") =>
    withCookie(api().get(`/api/v1/orders/${number}/status${query}`), cookie);

  /** A signed Stripe event for the order's payment, posted to the webhook. */
  const webhook = (type: "authorised" | "captured", orderId: string, amount: number) => {
    const id = `evt_status_${tag}_${eventIds.length}`;
    eventIds.push(id);
    const intent =
      type === "authorised"
        ? { status: "requires_capture", amount_capturable: amount }
        : { status: "succeeded", amount_received: amount };
    return sendStripeEvent(api, secret, {
      id,
      object: "event",
      type:
        type === "authorised"
          ? "payment_intent.amount_capturable_updated"
          : "payment_intent.succeeded",
      data: {
        object: {
          id: `pi_${orderId}`,
          object: "payment_intent",
          currency: "eur",
          amount,
          metadata: { orderId },
          ...intent,
        },
      },
    }).expect(204);
  };

  return { checkout, statusOf, webhook };
}
