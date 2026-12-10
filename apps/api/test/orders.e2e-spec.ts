import { orderListResponseSchema } from "@shelfwise/shared";

import { SIGN_IN } from "../src/common/request-user.js";

type ApiErrorBody = { message: string };

import { setup } from "./orders.fixture.js";

describe("GET /orders, /orders/:number (database) · lists", () => {
  const fixture = setup();
  const { orderFor, alice, api, book, gone, bob, as } = fixture;

  it("needs a signed-in user", async () => {
    const number = await orderFor(alice, 1);
    const list = await api().get("/api/v1/orders").expect(401);
    // The route needs a user (contract): ContractAuthGuard answers before the service.
    expect((list.body as ApiErrorBody).message).toBe(SIGN_IN);
    await api().get(`/api/v1/orders/${number}`).expect(401);
  });

  it("★ lists only the user's own orders, newest first, counting copies", async () => {
    const older = await orderFor(alice, 60, [[book, 2]]);
    const newer = await orderFor(alice, 5, [
      [book, 1],
      [gone, 3],
    ]);
    await orderFor(bob, 1); // someone else's
    await orderFor(null, 1); // a guest order with the same email isn't hers either

    as(alice);
    const body = orderListResponseSchema.parse(
      (await api().get("/api/v1/orders").expect(200)).body,
    );
    const mine = body.items.filter((o) => [older, newer].includes(o.number));
    expect(mine.map((o) => [o.number, o.itemCount])).toEqual([
      [newer, 4],
      [older, 2],
    ]);
    const all = await fixture.prisma.order.count({ where: { userId: alice } });
    expect(body.items).toHaveLength(all); // nothing of bob's or the guest's
    expect(body.pageInfo).toMatchObject({ page: 1, totalItems: all });
  });

  it("pages with the shared convention", async () => {
    const older = await orderFor(bob, 30);
    const newer = await orderFor(bob, 20);
    as(bob);
    const total = await fixture.prisma.order.count({ where: { userId: bob } });
    const first = orderListResponseSchema.parse(
      (await api().get("/api/v1/orders?limit=1").expect(200)).body,
    );
    const second = orderListResponseSchema.parse(
      (await api().get("/api/v1/orders?limit=1&page=2").expect(200)).body,
    );
    expect(first.pageInfo).toEqual({ page: 1, limit: 1, totalItems: total, totalPages: total });
    expect(first.items).toHaveLength(1);
    expect(second.items[0]!.number).not.toBe(first.items[0]!.number);
    // Every page together: each order exactly once, newest first.
    const pages = await Promise.all(
      Array.from({ length: total }, (_, i) =>
        api()
          .get(`/api/v1/orders?limit=1&page=${i + 1}`)
          .expect(200),
      ),
    );
    const numbers = pages.map((p) => orderListResponseSchema.parse(p.body).items[0]!.number);
    expect(new Set(numbers).size).toBe(total);
    expect(numbers.indexOf(newer)).toBeLessThan(numbers.indexOf(older));
    await api().get("/api/v1/orders?limit=500").expect(400);
  });
});
