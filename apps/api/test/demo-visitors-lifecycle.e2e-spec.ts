import { DEMO_ACCOUNTS, DEMO_RESTRICTED } from "@shelfwise/shared";

import { DEMO_UNAVAILABLE, MAX_DEMO_VISITORS } from "../src/modules/demo/demo-visitors.service.js";
import { setup } from "./demo-visitors.fixture.js";

describe("demo visitors · lifecycle and limits", () => {
  const fixture = setup();
  const exists = (id: string) => fixture.prisma.user.count({ where: { id } });
  const refresh = (cookie: string) =>
    fixture.api().post("/api/v1/auth/refresh").set("Cookie", cookie);

  it("★ refuses changes to the account itself, on the server", async () => {
    const visitor = await fixture.oneClick();
    const password = { currentPassword: DEMO_ACCOUNTS.guest.password, newPassword: "another-one" };
    const blocked = [
      () => visitor.send("post", "/account/password", password),
      () => visitor.send("delete", "/account", { confirm: "DELETE" }),
      () => visitor.send("post", "/auth/resend-verification"),
    ];
    for (const attempt of blocked) {
      expect((await attempt().expect(403)).body).toMatchObject({ message: DEMO_RESTRICTED });
    }
    await visitor.get("/admin/kpis").expect(403);
    expect(await exists(visitor.id)).toBe(1);
  });

  it("★ resets only its own data and keeps the session", async () => {
    const visitor = await fixture.oneClick();
    await fixture.prisma.shelfEntry.deleteMany({ where: { userId: visitor.id } });
    await visitor.send("patch", "/account/profile", { name: "Someone Else" }).expect(200);
    await visitor.send("post", "/auth/demo/reset").expect(204);
    const me = await visitor.get("/auth/me").expect(200);
    expect(me.body).toMatchObject({ id: visitor.id, name: "Demo Reader" });
    expect(await fixture.prisma.shelfEntry.count({ where: { userId: visitor.id } })).toBe(15);
    await refresh(visitor.cookie).expect(200);
  });

  it("★ extends on refresh, and deletes everything once expired", async () => {
    const visitor = await fixture.oneClick();
    const own = { where: { id: visitor.id } };
    const soon = new Date(Date.now() + 60_000);
    await fixture.prisma.user.update({ ...own, data: { demoExpiresAt: soon } });
    await refresh(visitor.cookie).expect(200);
    const { demoExpiresAt } = await fixture.prisma.user.findUniqueOrThrow(own);
    expect(demoExpiresAt!.getTime()).toBeGreaterThan(soon.getTime());

    await fixture.prisma.user.update({ ...own, data: { demoExpiresAt: new Date(0) } });
    await fixture.demo.purgeExpired();
    expect(await exists(visitor.id)).toBe(0);
    expect(await fixture.prisma.giftCard.count({ where: { purchaserUserId: visitor.id } })).toBe(0);
    expect(await exists((await fixture.oneClick()).id)).toBe(1);
  });

  it("deletes the account on sign-out, so its session can't come back", async () => {
    const visitor = await fixture.oneClick();
    await fixture.api().post("/api/v1/auth/logout").set("Cookie", visitor.cookie).expect(204);
    expect(await exists(visitor.id)).toBe(0);
    await refresh(visitor.cookie).expect(401);
  });

  it("★ never ends or resets a registered account", async () => {
    const reader = await fixture.prisma.user.create({
      data: { email: `registered-${Date.now()}@example.com`, name: "Registered" },
      select: { id: true },
    });
    await fixture.demo.end(reader.id);
    await expect(fixture.demo.reset(reader.id)).rejects.toThrow("Only a demo account");
    expect(await exists(reader.id)).toBe(1);
    await fixture.prisma.user.delete({ where: { id: reader.id }, select: { id: true } });
  });

  it("says so when the demo is full", async () => {
    vi.spyOn(fixture.prisma.user, "count").mockResolvedValue(MAX_DEMO_VISITORS);
    const res = await fixture.api().post("/api/v1/auth/demo").expect(409);
    expect(res.body).toMatchObject({ message: DEMO_UNAVAILABLE });
    vi.restoreAllMocks();
  });

  it("can't be registered over", async () => {
    const body = { email: "someone@shelfwise.example", password: "long enough", name: "X" };
    await fixture.api().post("/api/v1/auth/register").send(body).expect(409);
  });
});
