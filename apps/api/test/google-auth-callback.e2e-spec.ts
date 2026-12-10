import { setup } from "./google-auth.fixture.js";

describe("Google sign-in (database, Redis) · callback", () => {
  const fixture = setup();
  const { api, cookie, google, web, email } = fixture;

  it("starts at Google with a state, kept in a short-lived httpOnly cookie", async () => {
    const res = await api().get("/api/v1/auth/google").expect(302);
    const to = new URL(res.headers.location as string);
    expect(to.origin).toBe("https://accounts.google.com");
    const set = cookie(res, "sw_google")!;
    expect(set).toContain(to.searchParams.get("state")!);
    expect(set).toMatch(/HttpOnly/i);
    expect(set).toMatch(/Path=\/api\/v1\/auth\/google/);
  });

  it("refuses a callback whose state doesn't match this browser's", async () => {
    fixture.profile = google("forged");
    const start = await api().get("/api/v1/auth/google").expect(302);
    const res = await api()
      .get("/api/v1/auth/google/callback?code=one-time&state=someone-elses")
      .set("Cookie", cookie(start, "sw_google")!.split(";")[0]!)
      .expect(302);
    expect(res.headers.location).toBe(`${web}/auth/signin?error=google`);
    expect(await fixture.prisma.user.count({ where: { email: email("forged") } })).toBe(0);
  });

  it("goes back to sign-in quietly when the reader cancels at Google", async () => {
    const res = await api().get("/api/v1/auth/google/callback?error=access_denied").expect(302);
    expect(res.headers.location).toBe(`${web}/auth/signin`);
  });
});
