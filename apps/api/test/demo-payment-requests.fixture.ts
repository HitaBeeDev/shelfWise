import { giftCardPurchaseResponseSchema } from "@shelfwise/shared";
import type request from "supertest";
import type { Response } from "supertest";

import { PrismaService } from "../src/prisma/prisma.service.js";

export function demoPaymentRequests(
  api: () => ReturnType<typeof request>,
  getPrisma: () => PrismaService,
  isSignedIn: () => boolean,
  options: {
    book: string;
    email: string;
    carts: string[];
    giftCardIds: string[];
  },
) {
  const { book, email, carts, giftCardIds } = options;
  const address = {
    fullName: "Erika Mustermann",
    line1: "Musterstraße 1",
    postalCode: "10115",
    city: "Berlin",
    country: "DE",
  };
  const card = (number: string) => ({
    method: "card",
    card: { number, expMonth: 12, expYear: 2030, cvc: "123", holder: "Erika Mustermann" },
  });

  /** A cart with `copies` of the book: a guest's cookie, or the signed-in user's cart. */
  const cartWith = async (copies: number) => {
    const res = await api().get("/api/v1/cart").expect(200);
    carts.push((res.body as { id: string }).id);
    const cookie = isSignedIn() ? "" : String(res.headers["set-cookie"]).split(";")[0]!;
    await api()
      .post("/api/v1/cart/items")
      .set("Cookie", cookie)
      .send({ productId: book, quantity: copies })
      .expect(200);
    return cookie;
  };
  const checkout = async (cookie: string, extra: object = {}, status = 201): Promise<Response> =>
    api()
      .post("/api/v1/checkout")
      .set("Cookie", cookie)
      .send({ email, shippingAddress: address, shippingMethod: "STANDARD", ...extra })
      .expect(status);
  const confirm = async (clientSecret: string, payment: object, status = 200): Promise<Response> =>
    api().post("/api/v1/payments/demo/confirm").send({ clientSecret, payment }).expect(status);
  const orderRow = (id: string) =>
    getPrisma().order.findUniqueOrThrow({
      where: { id },
      select: {
        status: true,
        paymentLabel: true,
        giftCardCents: true,
        stripePaymentIntentId: true,
      },
    });
  const until = async (check: () => Promise<boolean>) => {
    for (let i = 0; i < 50; i++) {
      if (await check()) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error("timed out");
  };
  const buyGiftCard = async (amountCents: number) => {
    const res = await api()
      .post("/api/v1/gift-cards")
      .send({
        amountCents,
        recipientName: "Max",
        recipientEmail: email,
        senderName: "Erika",
        purchaserEmail: email,
        deliverOn: new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" }),
        payment: card("4242 4242 4242 4242"),
      })
      .expect(200);
    const body = giftCardPurchaseResponseSchema.parse(res.body);
    expect(body.status).toBe("succeeded");
    giftCardIds.push(body.card!.giftCardId);
    return body.card!.code;
  };

  return { card, cartWith, checkout, confirm, orderRow, until, buyGiftCard };
}
