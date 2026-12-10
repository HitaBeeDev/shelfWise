import { checkoutResponseSchema, orderSchema } from "@shelfwise/shared";
import request from "supertest";

export function afterSalesCheckout(
  api: () => ReturnType<typeof request>,
  email: string,
  books: { a: string; b: string },
) {
  const address = {
    fullName: "Erika Mustermann",
    line1: "Musterstraße 1",
    postalCode: "10115",
    city: "Berlin",
    country: "DE",
  };

  /** A paid-for (AUTHORIZED) order with 1 × A and 2 × B. */
  const authorizedOrder = async () => {
    await api().post("/api/v1/cart/items").send({ productId: books.a, quantity: 1 }).expect(200);
    await api().post("/api/v1/cart/items").send({ productId: books.b, quantity: 2 }).expect(200);
    const order = checkoutResponseSchema.parse(
      (
        await api()
          .post("/api/v1/checkout")
          .send({ email, shippingAddress: address, shippingMethod: "STANDARD" })
          .expect(201)
      ).body,
    );
    await api()
      .post("/api/v1/payments/demo/confirm")
      .send({
        clientSecret: order.clientSecret,
        payment: {
          method: "card",
          card: {
            number: "4242424242424242",
            expMonth: 12,
            expYear: 2030,
            cvc: "123",
            holder: "E",
          },
        },
      })
      .expect(200);
    return order;
  };
  const getOrder = async (number: string) =>
    orderSchema.parse((await api().get(`/api/v1/orders/${number}`).expect(200)).body);

  return { address, authorizedOrder, getOrder };
}
