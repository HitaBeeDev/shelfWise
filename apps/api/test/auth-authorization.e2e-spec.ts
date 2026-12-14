import { randomUUID } from "node:crypto";

import { SIGN_IN } from "../src/common/request-user.js";
import { AccessTokens } from "../src/modules/auth/access-tokens.js";
import { ADMINS_ONLY, SESSION_EXPIRED } from "../src/modules/auth/contract-auth.guard.js";
import { setup } from "./auth.fixture.js";

describe("auth (database, Redis) · authorization", () => {
  const fixture = setup();
  const { signedInUser, email, api, me } = fixture;

  it("★ enforces every route's contract auth level", async () => {
    const customer = await signedInUser("levels");
    const admin = await fixture.prisma.user.create({
      data: { email: email("admin"), name: "Admin", role: "ADMIN" },
    });
    const adminToken = await fixture.app
      .get(AccessTokens)
      .sign({ userId: admin.id, role: "ADMIN" });
    const adminRoute = () => api().get(`/api/v1/admin/books/${randomUUID()}`);

    // user: none → 401, an invalid token → 401 (the client refreshes), a valid one → 200
    expect((await me().expect(401)).body).toMatchObject({ message: SIGN_IN });
    expect((await me("not.a.token").expect(401)).body).toMatchObject({ message: SESSION_EXPIRED });
    // admin: none → 401, a customer → 403, an admin → past the guard (unknown id: 404)
    await adminRoute().expect(401);
    const forbidden = await adminRoute()
      .set("Authorization", `Bearer ${customer.accessToken}`)
      .expect(403);
    expect((forbidden.body as { message: string }).message).toBe(ADMINS_ONLY);
    await adminRoute().set("Authorization", `Bearer ${adminToken}`).expect(404);
    // optional (cart): a guest is fine, an invalid token is not
    await api().get("/api/v1/cart").expect(200);
    await api().get("/api/v1/cart").set("Authorization", "Bearer nope").expect(401);
    // public: an invalid token is ignored
    await api().get("/api/v1/genres").set("Authorization", "Bearer nope").expect(200);
    // a signed-in customer's own orders
    await api()
      .get("/api/v1/orders")
      .set("Authorization", `Bearer ${customer.accessToken}`)
      .expect(200);
    expect(admin.role).toBe("ADMIN");
  });
});
