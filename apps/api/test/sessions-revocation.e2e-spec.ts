import { randomUUID } from "node:crypto";

import { GRACE_MS, sessionKey, userSessionsKey } from "../src/modules/auth/refresh-token.js";
import { setup } from "./sessions.fixture.js";

describe("refresh sessions (Redis) · revocation", () => {
  const fixture = setup(3);
  const { later } = fixture;

  it("★ reuse after the window revokes the whole session, current token included", async () => {
    const userId = randomUUID();
    const { sessionId, refreshToken: t0 } = await fixture.store.create(userId);
    const r1 = await fixture.store.rotate(t0);
    const t1 = (r1 as { refreshToken: string }).refreshToken;

    later(GRACE_MS + 1_000);
    expect(await fixture.store.rotate(t0)).toEqual({ ok: false, reason: "reused", userId });
    expect(await fixture.redis.exists(sessionKey(sessionId))).toBe(0);
    expect(await fixture.redis.sismember(userSessionsKey(userId), sessionId)).toBe(0);
    // The thief's (or the victim's) current token is dead too.
    expect(await fixture.store.rotate(t1)).toEqual({ ok: false, reason: "invalid" });
  });

  it("a token two rotations old is reuse even inside the window", async () => {
    const userId = randomUUID();
    const { refreshToken: t0 } = await fixture.store.create(userId);
    const t1 = ((await fixture.store.rotate(t0)) as { refreshToken: string }).refreshToken;
    await fixture.store.rotate(t1);

    expect(await fixture.store.rotate(t0)).toMatchObject({ ok: false, reason: "reused" });
  });

  it("refuses malformed and unknown tokens without touching Redis state", async () => {
    const before = await fixture.redis.dbsize();
    expect(await fixture.store.rotate("garbage")).toEqual({ ok: false, reason: "invalid" });
    expect(await fixture.store.rotate(`${randomUUID()}.${"a".repeat(43)}`)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(await fixture.redis.dbsize()).toBe(before);
  });

  it("logout revokes only that session", async () => {
    const userId = randomUUID();
    const phone = await fixture.store.create(userId);
    const laptop = await fixture.store.create(userId);

    await fixture.store.revoke(phone.refreshToken);
    expect(await fixture.store.rotate(phone.refreshToken)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(await fixture.store.rotate(laptop.refreshToken)).toMatchObject({ ok: true });
    expect(await fixture.redis.smembers(userSessionsKey(userId))).toEqual([laptop.sessionId]);

    await fixture.store.revoke(phone.refreshToken); // twice, and garbage: no-ops
    await fixture.store.revoke("garbage");
  });

  it("log out everywhere revokes every session of the user and no one else's", async () => {
    const userId = randomUUID();
    const other = await fixture.store.create(randomUUID());
    const sessions = [await fixture.store.create(userId), await fixture.store.create(userId)];
    const expired = await fixture.store.create(userId);
    await fixture.redis.del(sessionKey(expired.sessionId)); // expired on its own, still listed

    expect(await fixture.store.revokeAll(userId)).toBe(2);
    for (const s of [...sessions, expired]) {
      expect(await fixture.store.rotate(s.refreshToken)).toEqual({ ok: false, reason: "invalid" });
    }
    expect(await fixture.redis.exists(userSessionsKey(userId))).toBe(0);
    expect(await fixture.store.rotate(other.refreshToken)).toMatchObject({ ok: true });
  });
});
