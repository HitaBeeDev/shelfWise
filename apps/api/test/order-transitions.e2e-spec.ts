import { randomUUID } from "node:crypto";

import { Test } from "@nestjs/testing";
import type { OrderStatus } from "@shelfwise/shared";

import { AppModule } from "../src/app.module.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import { OrderTransactions } from "../src/modules/events/order-transactions.js";
import {
  IllegalTransitionError,
  transitionOrder,
  UntrackedTransactionError,
} from "../src/modules/orders/transition-order.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testOrderNumber } from "./setup/order-number.js";

/**
 * ★ `transitionOrder()` against Postgres (CHECKLIST 14.4): the only status write. Legal
 * moves change the status and record the event in the same transaction; illegal or
 * stale ones write nothing.
 */
describe("transitionOrder (database)", () => {
  let prisma: PrismaService;
  let transactions: OrderTransactions;
  let events: AdminEvents;
  let close: () => Promise<void>;
  const email = `transition-${randomUUID().slice(0, 8)}@example.test`;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = await module.init();
    prisma = app.get(PrismaService);
    transactions = app.get(OrderTransactions);
    events = app.get(AdminEvents);
    close = () => app.close();
  }, 60_000);

  afterEach(() => vi.restoreAllMocks());

  afterAll(async () => {
    if (prisma) await prisma.order.deleteMany({ where: { email } });
    await close?.();
  });

  const orderIn = async (status: OrderStatus) => {
    const id = randomUUID();
    await prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        email,
        status,
        subtotalCents: 1299,
        shippingCents: 395,
        vatCents: 111,
        totalCents: 1694,
        shippingAddress: {},
      },
    });
    return id;
  };
  const state = async (id: string) => {
    const order = await prisma.order.findUniqueOrThrow({
      where: { id },
      select: {
        status: true,
        cancelReason: true,
        statusEvents: { select: { status: true }, orderBy: { at: "asc" } },
      },
    });
    return { ...order, statusEvents: order.statusEvents.map((e) => e.status) };
  };
  const move = (id: string, from: OrderStatus, to: OrderStatus, data = {}) =>
    transactions.run((tx) => transitionOrder(tx, id, from, to, data));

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
      transactions.run(async (tx) => {
        await tx.order.update({ where: { id }, data: { cartItemsRemovedAt: new Date() } });
        await transitionOrder(tx, id, "PENDING", "AUTHORIZED"); // stale: it's CANCELLED
      }),
    ).rejects.toThrow("is no longer PENDING");
    const row = await prisma.order.findUniqueOrThrow({
      where: { id },
      select: { status: true, cartItemsRemovedAt: true },
    });
    expect(row).toEqual({ status: "CANCELLED", cartItemsRemovedAt: null });
    expect((await state(id)).statusEvents).toEqual([]);
  });

  it("★ publishes order.status_changed after the commit, with the timeline's time", async () => {
    const id = await orderIn("PENDING");
    const seenInDb: string[] = [];
    const real = events.publish.bind(events);
    const publish = vi.spyOn(events, "publish").mockImplementation(async (event) => {
      // Read through the app's pool, outside the transaction: only committed data shows.
      if (event.name === "order.status_changed")
        seenInDb.push((await state(event.payload.orderId)).status);
      return real(event); // still the real publish (schema check included)
    });
    await move(id, "PENDING", "AUTHORIZED");

    const [timeline] = await prisma.orderStatusEvent.findMany({ where: { orderId: id } });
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
    const publish = vi.spyOn(events, "publish");
    await expect(
      transactions.run(async (tx) => {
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
      prisma.$transaction((tx) => transitionOrder(tx, id, "PENDING", "AUTHORIZED")),
    ).rejects.toBeInstanceOf(UntrackedTransactionError);
    expect(await state(id)).toEqual({ status: "PENDING", cancelReason: null, statusEvents: [] });
  });

  it("a failing publish doesn't fail the committed change", async () => {
    const id = await orderIn("PENDING");
    vi.spyOn(events, "publish").mockRejectedValue(new Error("socket down"));
    await expect(move(id, "PENDING", "AUTHORIZED")).resolves.toBeUndefined();
    expect((await state(id)).status).toBe("AUTHORIZED");
  });
});
