import { randomUUID } from "node:crypto";

import { loadConfig } from "../src/config/config.module.js";
import {
  GRACE_MS,
  hashSecret,
  parseRefreshToken,
  SESSION_TTL_SECONDS,
  sessionKey,
  SessionStore,
  userSessionsKey,
} from "../src/modules/auth/session-store.js";
import { RedisService } from "../src/redis/redis.service.js";

/**
 * ★ Refresh sessions in Redis (CHECKLIST 16 / 10.1): rotation, the grace window, reuse
 * detection and revocation, against a real Redis (database 2, isolated: the rotation is a
 * Lua script, which a mock wouldn't prove).
 */
describe("refresh sessions (Redis)", () => {
  let redis: RedisService;
  let store: SessionStore;

  beforeAll(async () => {
    const config = loadConfig();
    redis = new RedisService({
      env: { ...config.env, REDIS_URL: `${config.env.REDIS_URL.replace(/\/\d*$/, "")}/2` },
    });
    await redis.flushdb();
    store = new SessionStore(redis, config);
  });

  afterEach(() => vi.restoreAllMocks());

  afterAll(async () => {
    await redis.flushdb();
    await redis.quit();
  });

  /** Moves Date.now() (what the store and the script compare) forward by `ms`. */
  function later(ms: number): void {
    const now = Date.now() + ms;
    vi.spyOn(Date, "now").mockReturnValue(now);
  }

  it("stores only hashes, with the TTL, and lists the session under its user", async () => {
    const userId = randomUUID();
    const { sessionId, refreshToken } = await store.create(userId);
    const { secret } = parseRefreshToken(refreshToken)!;

    const stored = await redis.hgetall(sessionKey(sessionId));
    expect(stored).toMatchObject({ userId, current: hashSecret(secret), previous: "" });
    expect(JSON.stringify(stored)).not.toContain(secret);
    expect(await redis.ttl(sessionKey(sessionId))).toBeGreaterThan(SESSION_TTL_SECONDS - 5);
    expect(await redis.smembers(userSessionsKey(userId))).toEqual([sessionId]);
    expect(await redis.ttl(userSessionsKey(userId))).toBeGreaterThan(SESSION_TTL_SECONDS - 5);
  });

  it("rotates on every use: each new token works once, then becomes the previous one", async () => {
    const userId = randomUUID();
    const { sessionId, refreshToken: t0 } = await store.create(userId);

    const r1 = await store.rotate(t0);
    expect(r1).toMatchObject({ ok: true, userId, sessionId, grace: false });
    const t1 = (r1 as { refreshToken: string }).refreshToken;
    expect(t1).not.toBe(t0);

    const r2 = await store.rotate(t1);
    expect(r2).toMatchObject({ ok: true, grace: false });
    expect((r2 as { refreshToken: string }).refreshToken).not.toBe(t1);
  });

  it("★ grace window: the previous token returns the same new token, and the session lives", async () => {
    const userId = randomUUID();
    const { refreshToken: t0 } = await store.create(userId);
    const first = await store.rotate(t0);
    const t1 = (first as { refreshToken: string }).refreshToken;

    later(GRACE_MS - 1_000);
    const second = await store.rotate(t0);
    expect(second).toEqual({ ...first, grace: true });

    // The token both tabs now hold still rotates normally.
    expect(await store.rotate(t1)).toMatchObject({ ok: true, grace: false });
  });

  it("★ parallel refreshes with one token: one rotation, all get the same new token", async () => {
    const { refreshToken: t0 } = await store.create(randomUUID());

    const results = await Promise.all(Array.from({ length: 8 }, () => store.rotate(t0)));
    const tokens = new Set(results.map((r) => (r.ok ? r.refreshToken : r.reason)));
    expect(tokens.size).toBe(1);
    expect(results.filter((r) => r.ok && !r.grace)).toHaveLength(1);
    expect(results.filter((r) => r.ok && r.grace)).toHaveLength(7);
  });

  it("★ reuse after the window revokes the whole session, current token included", async () => {
    const userId = randomUUID();
    const { sessionId, refreshToken: t0 } = await store.create(userId);
    const r1 = await store.rotate(t0);
    const t1 = (r1 as { refreshToken: string }).refreshToken;

    later(GRACE_MS + 1_000);
    expect(await store.rotate(t0)).toEqual({ ok: false, reason: "reused", userId });
    expect(await redis.exists(sessionKey(sessionId))).toBe(0);
    expect(await redis.sismember(userSessionsKey(userId), sessionId)).toBe(0);
    // The thief's (or the victim's) current token is dead too.
    expect(await store.rotate(t1)).toEqual({ ok: false, reason: "invalid" });
  });

  it("a token two rotations old is reuse even inside the window", async () => {
    const userId = randomUUID();
    const { refreshToken: t0 } = await store.create(userId);
    const t1 = ((await store.rotate(t0)) as { refreshToken: string }).refreshToken;
    await store.rotate(t1);

    expect(await store.rotate(t0)).toMatchObject({ ok: false, reason: "reused" });
  });

  it("refuses malformed and unknown tokens without touching Redis state", async () => {
    const before = await redis.dbsize();
    expect(await store.rotate("garbage")).toEqual({ ok: false, reason: "invalid" });
    expect(await store.rotate(`${randomUUID()}.${"a".repeat(43)}`)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(await redis.dbsize()).toBe(before);
  });

  it("logout revokes only that session", async () => {
    const userId = randomUUID();
    const phone = await store.create(userId);
    const laptop = await store.create(userId);

    await store.revoke(phone.refreshToken);
    expect(await store.rotate(phone.refreshToken)).toEqual({ ok: false, reason: "invalid" });
    expect(await store.rotate(laptop.refreshToken)).toMatchObject({ ok: true });
    expect(await redis.smembers(userSessionsKey(userId))).toEqual([laptop.sessionId]);

    await store.revoke(phone.refreshToken); // twice, and garbage: no-ops
    await store.revoke("garbage");
  });

  it("log out everywhere revokes every session of the user and no one else's", async () => {
    const userId = randomUUID();
    const other = await store.create(randomUUID());
    const sessions = [await store.create(userId), await store.create(userId)];
    const expired = await store.create(userId);
    await redis.del(sessionKey(expired.sessionId)); // expired on its own, still listed

    expect(await store.revokeAll(userId)).toBe(2);
    for (const s of [...sessions, expired]) {
      expect(await store.rotate(s.refreshToken)).toEqual({ ok: false, reason: "invalid" });
    }
    expect(await redis.exists(userSessionsKey(userId))).toBe(0);
    expect(await store.rotate(other.refreshToken)).toMatchObject({ ok: true });
  });

  it("refreshing restarts the TTL of the session and of the user's list", async () => {
    const userId = randomUUID();
    const { sessionId, refreshToken } = await store.create(userId);
    await redis.expire(sessionKey(sessionId), 60);
    await redis.expire(userSessionsKey(userId), 60);

    await store.rotate(refreshToken);
    expect(await redis.ttl(sessionKey(sessionId))).toBeGreaterThan(SESSION_TTL_SECONDS - 5);
    expect(await redis.ttl(userSessionsKey(userId))).toBeGreaterThan(SESSION_TTL_SECONDS - 5);
  });
});
