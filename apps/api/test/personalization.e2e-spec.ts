import { setup } from "./personalization.fixture.js";

describe("personalization consent (database) · consent and withdrawal", () => {
  const fixture = setup();
  const { api, kinds, set, reader } = fixture;

  it("signed-in only", async () => {
    fixture.signedIn = null;
    await api().get("/api/v1/account/personalization").expect(401);
    await api().patch("/api/v1/account/personalization").send({ enabled: true }).expect(401);
  });

  it("is off by default: no recommendations, only the history they opted into", async () => {
    expect((await api().get("/api/v1/account/personalization").expect(200)).body).toEqual({
      enabled: false,
      since: null,
    });
    expect(await kinds()).toEqual(["RECENTLY_VIEWED"]);
  });

  it("on: records when, and the activity is used; on again keeps the first time", async () => {
    const on = await set(true);
    expect(on.enabled).toBe(true);
    expect(Date.now() - Date.parse(on.since!)).toBeLessThan(60_000);
    expect(await kinds()).toContain("PICKED_FOR_YOU");
    expect((await set(true)).since).toBe(on.since);
  });

  it("off withdraws at once, and keeps the reader's own settings", async () => {
    expect(await set(false)).toEqual({ enabled: false, since: null });
    expect(await kinds()).toEqual(["RECENTLY_VIEWED"]);
    expect(await fixture.prisma.userInterest.count({ where: { userId: reader } })).toBe(1);
  });
});
