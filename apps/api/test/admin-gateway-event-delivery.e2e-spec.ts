import { randomUUID } from "node:crypto";

import { type AdminSocketEvent, adminSocketEvents } from "@shelfwise/shared";

import { AdminEvents } from "../src/modules/events/admin-events.js";
import { setup } from "./admin-gateway.fixture.js";
import { allowMalformedAdminEvents } from "./setup/admin-event-contract.js";

describe("admin live feed (Socket.IO /admin) · event delivery", () => {
  const fixture = setup();
  const { connect, connected, order } = fixture;

  it("★ delivers a published event to every connected admin, matching its shared schema", async () => {
    const [a, b] = [connect(fixture.ADMIN_TOKEN), connect(fixture.ADMIN_TOKEN)];
    await Promise.all([connected(a), connected(b)]);

    const received = Promise.all(
      [a, b].map(
        (s) => new Promise<unknown>((resolve) => s.once("order.created", (p) => resolve(p))),
      ),
    );
    await fixture.app.get(AdminEvents).publish({ name: "order.created", payload: order });

    for (const payload of await received) {
      expect(adminSocketEvents["order.created"].parse(payload)).toEqual(order);
    }
  });

  it("sends every event name the client listens for", async () => {
    const socket = connect(fixture.ADMIN_TOKEN);
    await connected(socket);
    const events: AdminSocketEvent[] = [
      { name: "order.created", payload: order },
      { name: "order.paid", payload: order },
      {
        name: "order.status_changed",
        payload: { ...order, from: "PAID", to: "SHIPPED" },
      },
      {
        name: "stock.low",
        payload: {
          productId: randomUUID(),
          slug: "a-book",
          title: "A Book",
          stock: 1,
          threshold: 3,
          at: order.at,
        },
      },
    ].map((e) => ({ ...e, payload: { ...e.payload } })) as AdminSocketEvent[];

    const got: string[] = [];
    socket.onAny((name: string) => got.push(name));
    for (const event of events) await fixture.app.get(AdminEvents).publish(event);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(got).toEqual(events.map((e) => e.name));
  });

  it("★ sends only the schema's fields: anything extra (a customer's email) is stripped", async () => {
    const socket = connect(fixture.ADMIN_TOKEN);
    await connected(socket);
    const received = new Promise<unknown>((resolve) => socket.once("order.created", resolve));
    await fixture.app.get(AdminEvents).publish({
      name: "order.created",
      payload: { ...order, email: "customer@example.com", shippingAddress: { city: "Berlin" } },
    } as AdminSocketEvent);
    expect(await received).toEqual(order);
  });

  it("never sends a malformed event: publish throws and nothing reaches the socket", async () => {
    allowMalformedAdminEvents(); // on purpose here
    const socket = connect(fixture.ADMIN_TOKEN);
    await connected(socket);
    const got: string[] = [];
    socket.onAny((name: string) => got.push(name));

    await expect(
      fixture.app.get(AdminEvents).publish({
        name: "order.created",
        payload: { ...order, totalCents: -1 },
      }),
    ).rejects.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(got).toEqual([]);
  });
});
