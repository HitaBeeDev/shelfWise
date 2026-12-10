import { createHmac } from "node:crypto";

import type { Logger } from "@nestjs/common";

import type { RedisService } from "../../redis/redis.service.js";
import {
  GRACE_MS,
  hashSecret,
  parseRefreshToken,
  SESSION_TTL_SECONDS,
  sessionKey,
  userSessionsKey,
} from "./refresh-token.js";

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

export async function rotateSession(
  redis: Pick<RedisService, "eval" | "expire" | "srem">,
  log: Pick<Logger, "warn">,
  rotationKey: Buffer,
  refreshToken: string,
): Promise<RotateResult> {
  const parsed = parseRefreshToken(refreshToken);
  if (!parsed) return { ok: false, reason: "invalid" };
  const { sessionId, secret } = parsed;
  const next = createHmac("sha256", rotationKey)
    .update(`${sessionId}.${secret}`)
    .digest("base64url");
  const [outcome, userId] = (await redis.eval(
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
    await redis.srem(userSessionsKey(userId), sessionId);
    log.warn(`Refresh token reused for user ${userId}: session ${sessionId} revoked`);
    return { ok: false, reason: "reused", userId };
  }
  // Must outlive this session, which now lasts another full TTL.
  await redis.expire(userSessionsKey(userId), SESSION_TTL_SECONDS);
  return {
    ok: true,
    userId,
    sessionId,
    refreshToken: `${sessionId}.${next}`,
    grace: outcome === "grace",
  };
}
