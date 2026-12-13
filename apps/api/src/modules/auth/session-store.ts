import { createHmac, randomBytes, randomUUID } from "node:crypto";

import { Injectable, Logger } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { RedisService } from "../../redis/redis.service.js";
import {
  hashSecret,
  parseRefreshToken,
  SESSION_TTL_SECONDS,
  sessionKey,
  userSessionsKey,
} from "./refresh-token.js";
import { type RotateResult, rotateSession } from "./session-rotation.js";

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

  rotate(refreshToken: string): Promise<RotateResult> {
    return rotateSession(this.redis, this.log, this.rotationKey, refreshToken);
  }

  /** The session's user; null for an unknown or malformed token. */
  async revoke(refreshToken: string): Promise<string | null> {
    const parsed = parseRefreshToken(refreshToken);
    if (!parsed) return null;
    const userId = await this.redis.hget(sessionKey(parsed.sessionId), "userId");
    if (userId === null) return null;
    await this.redis
      .multi()
      .del(sessionKey(parsed.sessionId))
      .srem(userSessionsKey(userId), parsed.sessionId)
      .exec();
    return userId;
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
