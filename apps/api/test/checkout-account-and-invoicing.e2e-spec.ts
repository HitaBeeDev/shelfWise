import { checkoutResponseSchema } from "@shelfwise/shared";

import { setup } from "./checkout.fixture.js";

describe("POST /checkout (database) · account and invoicing", () => {
  const fixture = setup();
  const { checkout, guestWith, books, input, address, userId, api } = fixture;

  it("★ keeps a separate billing address; one equal to the shipping address is stored as none", async () => {
    const billing = {
      fullName: "Max Käufer",
      line1: "Ringstraße 2",
      postalCode: "1010",
      city: "Wien",
      country: "AT",
    };
    const billed = await checkout(await guestWith([[books.a, 1]]), {
      ...input,
      billingAddress: billing,
    }).expect(201);
    const id = checkoutResponseSchema.parse(billed.body).orderId;
    expect(
      (await fixture.prisma.order.findUniqueOrThrow({ where: { id } })).billingAddress,
    ).toEqual(billing);

    const same = await checkout(await guestWith([[books.a, 1]]), {
      ...input,
      billingAddress: { ...address, fullName: ` ${address.fullName.toUpperCase()} ` },
    }).expect(201);
    const sameId = checkoutResponseSchema.parse(same.body).orderId;
    expect(
      (await fixture.prisma.order.findUniqueOrThrow({ where: { id: sameId } })).billingAddress,
    ).toBeNull();

    await checkout(await guestWith([[books.a, 1]]), {
      ...input,
      billingAddress: { ...billing, country: "FR" },
    }).expect(400);
  });

  it("links a signed-in customer's order to their account", async () => {
    fixture.signedInUser = userId;
    await api().post("/api/v1/cart/items").send({ productId: books.b, quantity: 1 }).expect(200);
    const body = checkoutResponseSchema.parse((await checkout(null).expect(201)).body);
    const order = await fixture.prisma.order.findUniqueOrThrow({ where: { id: body.orderId } });
    expect(order.userId).toBe(userId);
  });

  it("numbers orders upwards, never reusing one", async () => {
    const cookie = await guestWith([[books.a, 1]]);
    const first = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
    const second = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
    const counter = (n: string) => Number(n.slice(-6));
    expect(counter(second.orderNumber)).toBeGreaterThan(counter(first.orderNumber));
  });
});
