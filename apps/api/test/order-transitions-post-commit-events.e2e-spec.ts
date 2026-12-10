import {
  transitionOrder,
  UntrackedTransactionError,
} from "../src/modules/orders/transition-order.js";
import { setup } from "./order-transitions.fixture.js";
import { testOrderNumber } from "./setup/order-number.js";

describe("transitionOrder (database) · post commit events", () => {
  const fixture = setup();
  const { orderIn, state, move } = fixture;

  it("★ publishes order.status_changed after the commit, with the timeline's time", async () => {
    const id = await orderIn("PENDING");
    const seenInDb: string[] = [];
    const real = fixture.events.publish.bind(fixture.events);
    const publish = vi.spyOn(fixture.events, "publish").mockImplementation(async (event) => {
      // Read through the app's pool, outside the transaction: only committed data shows.
      if (event.name === "order.status_changed")
        seenInDb.push((await state(event.payload.orderId)).status);
      return real(event); // still the real publish (schema check included)
    });
    await move(id, "PENDING", "AUTHORIZED");

    const [timeline] = await fixture.prisma.orderStatusEvent.findMany({ where: { orderId: id } });
    expect(publish).toHaveBeenCalledExactlyOnceWith({
      name: "order.status_changed",
      payload: {
        orderId: id,
        number: testOrderNumber(id),
        from: "PENDING",
        to: "AUTHORIZED",
        at: timeline!.at.toISOString(),
      },
    });
    expect(seenInDb).toEqual(["AUTHORIZED"]); // already committed when published
  });

  it("★ publishes nothing when the transaction rolls back after the change", async () => {
    const id = await orderIn("PENDING");
    const publish = vi.spyOn(fixture.events, "publish");
    await expect(
      fixture.transactions.run(async (tx) => {
        await transitionOrder(tx, id, "PENDING", "AUTHORIZED");
        throw new Error("Stripe unreachable"); // a later step in the same transaction fails
      }),
    ).rejects.toThrow("Stripe unreachable");
    expect(publish).not.toHaveBeenCalled();
    expect((await state(id)).status).toBe("PENDING");
  });

  it("★ refuses to run outside OrderTransactions, before writing anything", async () => {
    const id = await orderIn("PENDING");
    await expect(
      fixture.prisma.$transaction((tx) => transitionOrder(tx, id, "PENDING", "AUTHORIZED")),
    ).rejects.toBeInstanceOf(UntrackedTransactionError);
    expect(await state(id)).toEqual({ status: "PENDING", cancelReason: null, statusEvents: [] });
  });

  it("a failing publish doesn't fail the committed change", async () => {
    const id = await orderIn("PENDING");
    vi.spyOn(fixture.events, "publish").mockRejectedValue(new Error("socket down"));
    await expect(move(id, "PENDING", "AUTHORIZED")).resolves.toBeUndefined();
    expect((await state(id)).status).toBe("AUTHORIZED");
  });
});
