import { randomUUID } from "node:crypto";

import { ADMIN_ONLY } from "../src/modules/events/admin.gateway.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import { setup } from "./admin-gateway.fixture.js";

describe("admin live feed (Socket.IO /admin) · handshake", () => {
  const fixture = setup();
  const { connect, connected, order, customerId, refused, adminId } = fixture;

  it("★ lets an admin in with their access token", async () => {
    const socket = connect(fixture.ADMIN_TOKEN);
    await connected(socket);
    const received = new Promise<unknown>((resolve) => socket.once("order.paid", resolve));
    await fixture.app.get(AdminEvents).publish({ name: "order.paid", payload: order });
    expect(await received).toEqual(order);
  });

  it("★ refuses a connection without a token or with a wrong one", async () => {
    expect((await refused(connect(null))).message).toBe(ADMIN_ONLY);
    expect((await refused(connect("not-an-admin"))).message).toBe(ADMIN_ONLY);
  });

  it("★ refuses non-admins: a customer, a customer's token claiming ADMIN, an expired admin token", async () => {
    const customer = await fixture.tokens.sign({ userId: customerId, role: "CUSTOMER" });
    expect((await refused(connect(customer))).message).toBe(ADMIN_ONLY);
    // Signed by us with role ADMIN, but the database says CUSTOMER (a stale or leaked claim).
    const stale = await fixture.tokens.sign({ userId: customerId, role: "ADMIN" });
    expect((await refused(connect(stale))).message).toBe(ADMIN_ONLY);
    const expired = await fixture.tokens.sign({ userId: adminId, role: "ADMIN" }, -1);
    expect((await refused(connect(expired))).message).toBe(ADMIN_ONLY);
    // An admin whose account is gone.
    const deleted = await fixture.tokens.sign({ userId: randomUUID(), role: "ADMIN" });
    expect((await refused(connect(deleted))).message).toBe(ADMIN_ONLY);
  });
});
