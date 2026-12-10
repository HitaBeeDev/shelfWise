import { randomUUID } from "node:crypto";

import {
  GRACE_MS,
  hashSecret,
  parseRefreshToken,
  SESSION_TTL_SECONDS,
  sessionKey,
  userSessionsKey,
} from "../src/modules/auth/refresh-token.js";
import { setup } from "./sessions.fixture.js";

describe("refresh sessions (Redis) · rotation", () => {
  const fixture = setup();
  const { later } = fixture;

  it("stores only hashes, with the TTL, and lists the session under its user", async () => {
    const userId = randomUUID();
    const { sessionId, refreshToken } = await fixture.store.create(userId);
    const { secret } = parseRefreshToken(refreshToken)!;

    const stored = await fixture.redis.hgetall(sessionKey(sessionId));
    expect(stored).toMatchObject({ userId, current: hashSecret(secret), previous: "" });
    expect(JSON.stringify(stored)).not.toContain(secret);
    expect(await fixture.redis.ttl(sessionKey(sessionId))).toBeGreaterThan(SESSION_TTL_SECONDS - 5);
    expect(await fixture.redis.smembers(userSessionsKey(userId))).toEqual([sessionId]);
    expect(await fixture.redis.ttl(userSessionsKey(userId))).toBeGreaterThan(
      SESSION_TTL_SECONDS - 5,
    );
  });

  it("rotates on every use: each new token works once, then becomes the previous one", async () => {
    const userId = randomUUID();
    const { sessionId, refreshToken: t0 } = await fixture.store.create(userId);

    const r1 = await fixture.store.rotate(t0);
    expect(r1).toMatchObject({ ok: true, userId, sessionId, grace: false });
    const t1 = (r1 as { refreshToken: string }).refreshToken;
    expect(t1).not.toBe(t0);

    const r2 = await fixture.store.rotate(t1);
    expect(r2).toMatchObject({ ok: true, grace: false });
    expect((r2 as { refreshToken: string }).refreshToken).not.toBe(t1);
  });

  it("★ grace window: the previous token returns the same new token, and the session lives", async () => {
    const userId = randomUUID();
    const { refreshToken: t0 } = await fixture.store.create(userId);
    const first = await fixture.store.rotate(t0);
    const t1 = (first as { refreshToken: string }).refreshToken;

    later(GRACE_MS - 1_000);
    const second = await fixture.store.rotate(t0);
    expect(second).toEqual({ ...first, grace: true });

    // The token both tabs now hold still rotates normally.
    expect(await fixture.store.rotate(t1)).toMatchObject({ ok: true, grace: false });
  });

  it("★ parallel refreshes with one token: one rotation, all get the same new token", async () => {
    const { refreshToken: t0 } = await fixture.store.create(randomUUID());

    const results = await Promise.all(Array.from({ length: 8 }, () => fixture.store.rotate(t0)));
    const tokens = new Set(results.map((r) => (r.ok ? r.refreshToken : r.reason)));
    expect(tokens.size).toBe(1);
    expect(results.filter((r) => r.ok && !r.grace)).toHaveLength(1);
    expect(results.filter((r) => r.ok && r.grace)).toHaveLength(7);
  });

  it("refreshing restarts the TTL of the session and of the user's list", async () => {
    const userId = randomUUID();
    const { sessionId, refreshToken } = await fixture.store.create(userId);
    await fixture.redis.expire(sessionKey(sessionId), 60);
    await fixture.redis.expire(userSessionsKey(userId), 60);

    await fixture.store.rotate(refreshToken);
    expect(await fixture.redis.ttl(sessionKey(sessionId))).toBeGreaterThan(SESSION_TTL_SECONDS - 5);
    expect(await fixture.redis.ttl(userSessionsKey(userId))).toBeGreaterThan(
      SESSION_TTL_SECONDS - 5,
    );
  });
});
