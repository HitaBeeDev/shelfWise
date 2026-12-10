import { orderPaidEventSchema } from "@shelfwise/shared";

import { setup } from "./payment-captured.fixture.js";

describe("payment captured (database) · capture reconciliation", () => {
  const { orderWith, captured, status, emails, published, tag } = setup();

  it("marks an AUTHORIZED order PAID, queues the confirmation and publishes order.paid", async () => {
    const id = await orderWith("AUTHORIZED");
    await captured(id).expect(204);
    expect(await status(id)).toBe("PAID");
    expect(emails).toEqual([`order-confirmation:${id}`]);
    // The status change (every one is announced, OrderTransactions), then order.paid.
    const names = (published as { name: string }[]).map((e) => e.name);
    expect(names.sort()).toEqual(["order.paid", "order.status_changed"]);
    const changed = (published as { name: string; payload: { from: string; to: string } }[]).find(
      (e) => e.name === "order.status_changed",
    );
    expect(changed!.payload).toMatchObject({ from: "AUTHORIZED", to: "PAID" });
    const event = (published as { name: string; payload: unknown }[]).find(
      (e) => e.name === "order.paid",
    )!;
    expect(orderPaidEventSchema.parse(event.payload)).toMatchObject({
      orderId: id,
      totalCents: 2993,
      itemCount: 2,
    });
  });

  it("does it once: redelivery and a second event for the same payment change nothing", async () => {
    const id = await orderWith("AUTHORIZED");
    const eventId = `evt_cap_${tag}_once`;
    await captured(id, { eventId }).expect(204);
    await captured(id, { eventId }).expect(204); // Stripe redelivers
    await captured(id).expect(204); // another event, new id
    expect(emails).toEqual([`order-confirmation:${id}`]);
    expect(published).toHaveLength(2); // one status change + one order.paid, not repeated
  });

  it("changes nothing when the captured amount isn't the order total", async () => {
    const id = await orderWith("AUTHORIZED");
    await captured(id, { amount: 1 }).expect(204);
    expect(await status(id)).toBe("AUTHORIZED");
    expect(emails).toEqual([]);
  });

  it("★ never marks PAID an order whose stock wasn't reserved (captured by hand), only logs it", async () => {
    for (const s of ["PENDING", "CANCELLED", "EXPIRED"] as const) {
      const id = await orderWith(s);
      await captured(id).expect(204);
      expect(await status(id)).toBe(s);
    }
    expect(emails).toEqual([]);
    expect(published).toEqual([]);
  });
});
