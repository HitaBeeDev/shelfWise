import {
  buyAgainResultSchema,
  orderListResponseSchema,
  supportRequestListSchema,
  supportRequestSchema,
} from "@shelfwise/shared";

import { AdminSupportService } from "../src/modules/orders/after-sales/admin-support.service.js";
import type { AfterSalesFixture } from "./after-sales.fixture.js";

export function customerCases(fixture: AfterSalesFixture) {
  const { api, tag, email } = fixture;

  it("filters my orders by title, number and status, and buys again", async () => {
    const all = orderListResponseSchema.parse((await api().get("/api/v1/orders").expect(200)).body);
    expect(all.items.length).toBeGreaterThanOrEqual(2);
    const byTitle = orderListResponseSchema.parse(
      (
        await api()
          .get(`/api/v1/orders?q=${encodeURIComponent(`after b ${tag}`)}`)
          .expect(200)
      ).body,
    );
    expect(byTitle.items.length).toBeGreaterThanOrEqual(1);
    const byNumber = orderListResponseSchema.parse(
      (await api().get(`/api/v1/orders?q=${all.items[0]!.number}`).expect(200)).body,
    );
    expect(byNumber.items.map((o) => o.number)).toEqual([all.items[0]!.number]);
    const delivered = orderListResponseSchema.parse(
      (await api().get("/api/v1/orders?status=DELIVERED").expect(200)).body,
    );
    expect(delivered.items.every((o) => o.status === "DELIVERED")).toBe(true);
    const future = orderListResponseSchema.parse(
      (await api().get("/api/v1/orders?from=2099-01-01").expect(200)).body,
    );
    expect(future.items).toEqual([]);

    const again = buyAgainResultSchema.parse(
      (await api().post(`/api/v1/orders/${delivered.items[0]!.number}/buy-again`).expect(200)).body,
    );
    expect(again.added.length).toBeGreaterThan(0);
  });

  it("takes support requests from guests and users, linked only to the user's own order", async () => {
    const mine = orderListResponseSchema.parse((await api().get("/api/v1/orders").expect(200)).body)
      .items[0]!.number;
    const created = supportRequestSchema.parse(
      (
        await api()
          .post("/api/v1/support/requests")
          .send({ topic: "DAMAGED", orderNumber: mine, message: "The cover arrived torn." })
          .expect(201)
      ).body,
    );
    expect(created.orderNumber).toBe(mine);

    fixture.signedIn = false;
    const guest = supportRequestSchema.parse(
      (
        await api()
          .post("/api/v1/support/requests")
          .send({
            topic: "ORDER_QUESTION",
            email,
            orderNumber: mine,
            message: "Where is my parcel?",
          })
          .expect(201)
      ).body,
    );
    expect(guest.orderNumber).toBeNull(); // a guest can't attach someone's order
    await api()
      .post("/api/v1/support/requests")
      .send({ topic: "OTHER", message: "No email given here" })
      .expect(400);
    fixture.signedIn = true;

    await fixture.app
      .get(AdminSupportService)
      .answer(created.id, "We're sending a new copy.", true);
    const list = supportRequestListSchema.parse(
      (await api().get("/api/v1/support/requests").expect(200)).body,
    );
    expect(list.requests[0]).toMatchObject({
      status: "CLOSED",
      answer: "We're sending a new copy.",
    });
  });
}
