import { randomUUID } from "node:crypto";

import { orderSchema, type OrderStatus } from "@shelfwise/shared";

type ApiErrorBody = { message: string };

import { setup } from "./admin-orders.fixture.js";

describe("PATCH /admin/orders/:id/status (database) · fulfillment", () => {
  const fixture = setup();
  const { orderIn, patch, row, emails, stripe } = fixture;

  it("is refused without an admin", async () => {
    const id = await orderIn("PAID");
    fixture.admin = false;
    await patch(id, { action: "FULFIL" }).expect(401);
    expect((await row(id)).status).toBe("PAID");
  });

  it("fulfils, ships with a tracking number (and queues the email), delivers", async () => {
    const id = await orderIn("PAID");
    const fulfilled = orderSchema.parse((await patch(id, { action: "FULFIL" }).expect(200)).body);
    expect(fulfilled.status).toBe("FULFILLED");

    const noTracking = await patch(id, { action: "SHIP" }).expect(400);
    expect(JSON.stringify(noTracking.body)).toContain("trackingNumber");
    const shipped = orderSchema.parse(
      (await patch(id, { action: "SHIP", trackingNumber: " 00340434161094042557 " }).expect(200))
        .body,
    );
    expect(shipped).toMatchObject({ status: "SHIPPED", trackingNumber: "00340434161094042557" });
    expect(emails).toEqual([["order-shipped", id]]);

    const delivered = orderSchema.parse((await patch(id, { action: "DELIVER" }).expect(200)).body);
    expect(delivered.status).toBe("DELIVERED");
    expect(delivered.history.map((h) => h.status)).toEqual(["FULFILLED", "SHIPPED", "DELIVERED"]);
    expect(stripe).toEqual([]); // no money moves on fulfilment
  });

  it("★ answers 409 for an action the status doesn't allow, and changes nothing", async () => {
    const cases: [OrderStatus, object, string][] = [
      ["PENDING", { action: "FULFIL" }, "An order that is PENDING can't be fulfilled."],
      ["AUTHORIZED", { action: "FULFIL" }, "An order that is AUTHORIZED can't be fulfilled."],
      [
        "PAID",
        { action: "SHIP", trackingNumber: "123" },
        "An order that is PAID can't be shipped.",
      ],
      [
        "SHIPPED",
        { action: "CANCEL", reason: "ADMIN" },
        "An order that is SHIPPED can't be cancelled.",
      ],
      [
        "REFUNDED",
        { action: "CANCEL", reason: "ADMIN" },
        "An order that is REFUNDED can't be cancelled.",
      ],
    ];
    for (const [status, body, message] of cases) {
      const id = await orderIn(status);
      const res = await patch(id, body).expect(409);
      expect((res.body as ApiErrorBody).message).toBe(message);
      expect((await row(id)).status).toBe(status);
    }
    expect(stripe).toEqual([]);
  });

  it("answers 404 for an unknown or malformed id, and 400 for an unknown action", async () => {
    await patch(randomUUID(), { action: "FULFIL" }).expect(404);
    await patch("not-an-id", { action: "FULFIL" }).expect(404);
    await patch(await orderIn("PAID"), { action: "TELEPORT" }).expect(400);
  });
});
