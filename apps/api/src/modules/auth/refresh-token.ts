import { createHash } from "node:crypto";

import { REFRESH_GRACE_SECONDS, REFRESH_TOKEN_TTL_DAYS } from "@shelfwise/shared";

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
