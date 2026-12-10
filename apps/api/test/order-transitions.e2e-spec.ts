import type { OrderStatus } from "@shelfwise/shared";

import { IllegalTransitionError, transitionOrder } from "../src/modules/orders/transition-order.js";
import { setup } from "./order-transitions.fixture.js";

describe("transitionOrder (database) · database transitions", () => {
  const fixture = setup();
  const { orderIn, move, state } = fixture;

  it("moves an order along the allowed path, recording each step", async () => {
    const id = await orderIn("PENDING");
    await move(id, "PENDING", "AUTHORIZED");
    await move(id, "AUTHORIZED", "PAID");
    await move(id, "PAID", "FULFILLED");
    expect(await state(id)).toEqual({
      status: "FULFILLED",
      cancelReason: null,
      statusEvents: ["AUTHORIZED", "PAID", "FULFILLED"],
    });
  });

  it("writes the fields that change with the status in the same update", async () => {
    const id = await orderIn("PENDING");
    await move(id, "PENDING", "CANCELLED", { cancelReason: "OUT_OF_STOCK" });
    expect(await state(id)).toMatchObject({ status: "CANCELLED", cancelReason: "OUT_OF_STOCK" });
  });

  it("★ rejects an illegal move and writes nothing", async () => {
    const cases: [OrderStatus, OrderStatus][] = [
      ["PENDING", "PAID"], // skipping the authorisation
      ["AUTHORIZED", "SHIPPED"], // shipping unpaid
      ["PAID", "CANCELLED"], // money taken: refund instead
      ["CANCELLED", "AUTHORIZED"], // a final status
      ["EXPIRED", "PAID"],
    ];
    for (const [from, to] of cases) {
      const id = await orderIn(from);
      await expect(move(id, from, to)).rejects.toBeInstanceOf(IllegalTransitionError);
      expect(await state(id)).toEqual({ status: from, cancelReason: null, statusEvents: [] });
    }
  });

  it("refuses when the order isn't in `from` any more, and rolls back the caller's work", async () => {
    const id = await orderIn("CANCELLED");
    await expect(
      fixture.transactions.run(async (tx) => {
        await tx.order.update({ where: { id }, data: { cartItemsRemovedAt: new Date() } });
        await transitionOrder(tx, id, "PENDING", "AUTHORIZED"); // stale: it's CANCELLED
      }),
    ).rejects.toThrow("is no longer PENDING");
    const row = await fixture.prisma.order.findUniqueOrThrow({
      where: { id },
      select: { status: true, cartItemsRemovedAt: true },
    });
    expect(row).toEqual({ status: "CANCELLED", cartItemsRemovedAt: null });
    expect((await state(id)).statusEvents).toEqual([]);
  });
});
