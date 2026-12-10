import { authResponseSchema, COOKIES } from "@shelfwise/shared";

import { setup } from "./auth.fixture.js";

describe("auth (database, Redis) · session lifecycle", () => {
  const fixture = setup();
  const { register, refresh, cookieOf, me, setCookie, api, login, email } = fixture;

  it("★ refresh rotates the cookie and returns a new access token; the old cookie works only within the grace window", async () => {
    const first = await register("refresh").expect(201);
    const second = await refresh(cookieOf(first)).expect(200);
    const body = authResponseSchema.parse(second.body);
    expect(cookieOf(second)).not.toBe(cookieOf(first));
    await me(body.accessToken).expect(200);

    // Another tab with the previous cookie, a moment later: the same new cookie back.
    const otherTab = await refresh(cookieOf(first)).expect(200);
    expect(cookieOf(otherTab)).toBe(cookieOf(second));
  });

  it("★ refresh without a valid cookie is 401 and clears the cookie", async () => {
    const none = await refresh().expect(401);
    expect(setCookie(none)).toMatch(/Expires=Thu, 01 Jan 1970/);
    const garbage = await refresh(`${COOKIES.refresh}=garbage`).expect(401);
    expect(setCookie(garbage)).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it("logout ends the session and clears the cookie", async () => {
    const res = await register("logout").expect(201);
    const out = await api().post("/api/v1/auth/logout").set("Cookie", cookieOf(res)).expect(204);
    expect(setCookie(out)).toMatch(/Expires=Thu, 01 Jan 1970/);
    await refresh(cookieOf(res)).expect(401);
    await api().post("/api/v1/auth/logout").expect(204); // signed out already: still 204
  });

  it("★ log out everywhere ends every session of the user", async () => {
    const phone = await register("everywhere").expect(201);
    const laptop = await login("everywhere").expect(200);
    const { accessToken } = authResponseSchema.parse(laptop.body);
    await api()
      .post("/api/v1/auth/logout-all")
      .set("Authorization", `Bearer ${accessToken}`)
      .expect(204);
    await refresh(cookieOf(phone)).expect(401);
    await refresh(cookieOf(laptop)).expect(401);
  });

  it("a deleted account's refresh cookie stops working", async () => {
    const res = await register("deleted").expect(201);
    await fixture.prisma.user.delete({ where: { email: email("deleted") } });
    await refresh(cookieOf(res)).expect(401);
  });
});
