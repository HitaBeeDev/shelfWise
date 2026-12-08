import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";

import { Injectable, Logger } from "@nestjs/common";
import { REFRESH_GRACE_SECONDS, REFRESH_TOKEN_TTL_DAYS } from "@shelfwise/shared";

import { AppConfig } from "../../config/config.module.js";
import { RedisService } from "../../redis/redis.service.js";

export const SESSION_TTL_SECONDS = REFRESH_TOKEN_TTL_DAYS * 86_400;
export const GRACE_MS = REFRESH_GRACE_SECONDS * 1_000;

export const sessionKey = (sessionId: string) => `session:${sessionId}`;
export const userSessionsKey = (userId: string) => `user-sessions:${userId}`;

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SECRET = /^[A-Za-z0-9_-]{43}$/;

export function parseRefreshToken(token: string): { sessionId: string; secret: string } | null {
  const [sessionId = "", secret = "", extra] = token.split(".");
  if (extra !== undefined || !SESSION_ID.test(sessionId) || !SECRET.test(secret)) return null;
  return { sessionId, secret };
}

/** The secrets are random, so no salt is needed. */
export const hashSecret = (secret: string) => createHash("sha256").update(secret).digest("hex");

/**
 * ARGV: presented secret hash, next secret hash, now ms, grace ms, TTL s.
 */
const ROTATE_SCRIPT = `
local s = redis.call('HMGET', KEYS[1], 'current', 'previous', 'rotatedAt', 'userId')
if not s[1] then return {'missing', ''} end
if s[1] == ARGV[1] then
  redis.call('HSET', KEYS[1], 'current', ARGV[2], 'previous', ARGV[1], 'rotatedAt', ARGV[3])
  redis.call('EXPIRE', KEYS[1], ARGV[5])
  return {'rotated', s[4]}
end
if s[2] == ARGV[1] and s[1] == ARGV[2] and tonumber(ARGV[3]) - tonumber(s[3]) <= tonumber(ARGV[4]) then
  return {'grace', s[4]}
end
redis.call('DEL', KEYS[1])
return {'reused', s[4]}
`;

export type RotateResult =
  /** `grace`: the presented token had just been rotated, e.g. by another tab. */
  | { ok: true; userId: string; sessionId: string; refreshToken: string; grace: boolean }
  | { ok: false; reason: "invalid" }
  /** An old token came back after the grace window, so the session was revoked. */
  | { ok: false; reason: "reused"; userId: string };

/**
 * One sign-in is one family of rotating refresh tokens. The previous token stays valid for
 * a short grace window and yields the same new token (two tabs, React StrictMode); any
 * other old token means a copy leaked, so the session is revoked. Check and rotate are one
 * Lua script so concurrent refreshes can't both rotate.
 *
 * The same new token is produced without storing tokens: the next secret is an HMAC of the
 * presented one, which Redis (hashes only) can't compute. Redis down fails closed.
 */
@Injectable()
export class SessionStore {
  private readonly log = new Logger("SessionStore");
  private readonly rotationKey: Buffer;

  constructor(
    private readonly redis: RedisService,
    config: AppConfig,
  ) {
    this.rotationKey = createHmac("sha256", config.env.COOKIE_SECRET)
      .update("shelfwise refresh-token rotation v1")
      .digest();
  }

  private nextSecret(sessionId: string, secret: string): string {
    return createHmac("sha256", this.rotationKey)
      .update(`${sessionId}.${secret}`)
      .digest("base64url");
  }

  async create(userId: string): Promise<{ sessionId: string; refreshToken: string }> {
    const sessionId = randomUUID();
    const secret = randomBytes(32).toString("base64url");
    const now = String(Date.now());
    await this.redis
      .multi()
      .hset(sessionKey(sessionId), {
        userId,
        current: hashSecret(secret),
        previous: "",
        rotatedAt: now,
        createdAt: now,
      })
      .expire(sessionKey(sessionId), SESSION_TTL_SECONDS)
      .sadd(userSessionsKey(userId), sessionId)
      .expire(userSessionsKey(userId), SESSION_TTL_SECONDS)
      .exec();
    return { sessionId, refreshToken: `${sessionId}.${secret}` };
  }

  async rotate(refreshToken: string): Promise<RotateResult> {
    const parsed = parseRefreshToken(refreshToken);
    if (!parsed) return { ok: false, reason: "invalid" };
    const { sessionId, secret } = parsed;
    const next = this.nextSecret(sessionId, secret);
    const [outcome, userId] = (await this.redis.eval(
      ROTATE_SCRIPT,
      1,
      sessionKey(sessionId),
      hashSecret(secret),
      hashSecret(next),
      String(Date.now()),
      String(GRACE_MS),
      String(SESSION_TTL_SECONDS),
    )) as [string, string];

    if (outcome === "missing") return { ok: false, reason: "invalid" };
    if (outcome === "reused") {
      await this.redis.srem(userSessionsKey(userId), sessionId);
      this.log.warn(`Refresh token reused for user ${userId}: session ${sessionId} revoked`);
      return { ok: false, reason: "reused", userId };
    }
    // Must outlive this session, which now lasts another full TTL.
    await this.redis.expire(userSessionsKey(userId), SESSION_TTL_SECONDS);
    return {
      ok: true,
      userId,
      sessionId,
      refreshToken: `${sessionId}.${next}`,
      grace: outcome === "grace",
    };
  }

  /** Unknown or malformed tokens are a no-op. */
  async revoke(refreshToken: string): Promise<void> {
    const parsed = parseRefreshToken(refreshToken);
    if (!parsed) return;
    const userId = await this.redis.hget(sessionKey(parsed.sessionId), "userId");
    if (userId === null) return;
    await this.redis
      .multi()
      .del(sessionKey(parsed.sessionId))
      .srem(userSessionsKey(userId), parsed.sessionId)
      .exec();
  }

  async revokeAll(userId: string): Promise<number> {
    const ids = await this.redis.smembers(userSessionsKey(userId));
    const tx = this.redis.multi();
    for (const id of ids) tx.del(sessionKey(id));
    const results = await tx.del(userSessionsKey(userId)).exec();
    // Expired sessions are still listed, so count only the ones deleted.
    return (results ?? []).slice(0, ids.length).filter(([, n]) => n === 1).length;
  }
}
