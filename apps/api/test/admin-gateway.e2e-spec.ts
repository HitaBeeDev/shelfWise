import { randomUUID } from "node:crypto";

import { hash } from "@node-rs/argon2";
import { authResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { ADMIN_ONLY } from "../src/modules/events/admin.gateway.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";

const WEB = "http://localhost:3000";

import { setup } from "./admin-gateway.fixture.js";

describe("admin live feed (Socket.IO /admin) · handshake", () => {
  const fixture = setup();
  const { tag, PASSWORD, connect, connected, order, customerId, refused, adminId } = fixture;

  it("★ lets an admin in with the token from a real sign-in, and again after a refresh", async () => {
    // What the website does: POST /auth/login, keep the access token in memory, hand it to
    // the socket's `auth` callback; later POST /auth/refresh with the cookie for a new one.
    const api = () => request(fixture.app.getHttpServer() as App);
    const login = await api()
      .post("/api/v1/auth/login")
      .set("Origin", WEB)
      .send({ email: `feed-admin-${tag}@example.com`, password: PASSWORD })
      .expect(200);
    const { accessToken, user } = authResponseSchema.parse(login.body);
    expect(user.role).toBe("ADMIN");

    const first = connect(accessToken);
    await connected(first);
    const received = new Promise<unknown>((resolve) => first.once("order.paid", resolve));
    await fixture.app.get(AdminEvents).publish({ name: "order.paid", payload: order });
    expect(await received).toEqual(order);
    first.disconnect();

    const cookie = String(login.headers["set-cookie"]).split(";")[0]!;
    const refreshed = await api()
      .post("/api/v1/auth/refresh")
      .set("Origin", WEB)
      .set("Cookie", cookie)
      .expect(200);
    const fresh = authResponseSchema.parse(refreshed.body).accessToken;
    await connected(connect(fresh));

    // A customer's real sign-in token is refused, however it is obtained.
    await fixture.prisma.user.update({
      where: { id: customerId },
      data: { passwordHash: await hash(PASSWORD) },
    });
    const customer = await api()
      .post("/api/v1/auth/login")
      .set("Origin", WEB)
      .send({ email: `feed-customer-${tag}@example.com`, password: PASSWORD })
      .expect(200);
    const customerToken = authResponseSchema.parse(customer.body).accessToken;
    expect((await refused(connect(customerToken))).message).toBe(ADMIN_ONLY);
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
