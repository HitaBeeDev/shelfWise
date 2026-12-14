import { authResponseSchema, COOKIES } from "@shelfwise/shared";

import { setup } from "./auth.fixture.js";

describe("auth (database, Redis) · session lifecycle", () => {
  const fixture = setup();
  const { signedInUser, signInAgain, refresh, cookieOf, me, setCookie, api, email } = fixture;

  it("★ refresh rotates the cookie and returns a new access token; the old cookie works only within the grace window", async () => {
    const first = await signedInUser("refresh");
    const second = await refresh(first.cookie).expect(200);
    const body = authResponseSchema.parse(second.body);
    expect(cookieOf(second)).not.toBe(first.cookie);
    await me(body.accessToken).expect(200);

    // Another tab with the previous cookie, a moment later: the same new cookie back.
    const otherTab = await refresh(first.cookie).expect(200);
    expect(cookieOf(otherTab)).toBe(cookieOf(second));
  });

  it("★ refresh without a valid cookie is 401 and clears the cookie", async () => {
    const none = await refresh().expect(401);
    expect(setCookie(none)).toMatch(/Expires=Thu, 01 Jan 1970/);
    const garbage = await refresh(`${COOKIES.refresh}=garbage`).expect(401);
    expect(setCookie(garbage)).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it("logout ends the session and clears the cookie", async () => {
    const res = await signedInUser("logout");
    const out = await api().post("/api/v1/auth/logout").set("Cookie", res.cookie).expect(204);
    expect(setCookie(out)).toMatch(/Expires=Thu, 01 Jan 1970/);
    await refresh(res.cookie).expect(401);
    await api().post("/api/v1/auth/logout").expect(204); // signed out already: still 204
  });

  it("★ log out everywhere ends every session of the user", async () => {
    const phone = await signedInUser("everywhere");
    const laptop = await signInAgain(phone.user.id);
    await api()
      .post("/api/v1/auth/logout-all")
      .set("Authorization", `Bearer ${laptop.accessToken}`)
      .expect(204);
    await refresh(phone.cookie).expect(401);
    await refresh(laptop.cookie).expect(401);
  });

  it("★ ends a session that isn't a demo visitor's, from before personal sign-in was removed", async () => {
    const res = await signedInUser("old");
    await fixture.prisma.user.update({
      where: { id: res.user.id },
      data: { demoExpiresAt: null },
    });
    await refresh(res.cookie).expect(401);
    await refresh(res.cookie).expect(401);
  });

  it("a deleted account's refresh cookie stops working", async () => {
    const res = await signedInUser("deleted");
    await fixture.prisma.user.delete({ where: { email: email("deleted") } });
    await refresh(res.cookie).expect(401);
  });
});
