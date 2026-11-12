import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { COOKIES, GUEST_CART_RETENTION_DAYS } from "@shelfwise/shared";

/*
 * ★ The guest cart cookie (CHECKLIST 13). Pure.
 *
 * Value: `<token>.<signature>`. The token is 32 random bytes (base64url), the signature
 * HMAC-SHA256(token, COOKIE_SECRET). Two layers:
 *
 * - The **signature** lets the API refuse a forged or edited cookie before touching the
 *   database, and rotating COOKIE_SECRET invalidates every guest cookie at once.
 * - Only the token's **SHA-256** is stored (`carts.guest_token_hash`), like the email
 *   verification tokens: a database leak doesn't hand out working cart cookies.
 */

export const GUEST_CART_COOKIE = COOKIES.guestCart;
/** Sent only to the API, never readable by page scripts. */
export const GUEST_CART_COOKIE_PATH = "/api/v1";
/**
 * Matches the privacy promise: guest carts unused for GUEST_CART_RETENTION_DAYS are
 * deleted. The cookie is re-sent (and its age reset) on every cart response.
 */
export const GUEST_CART_MAX_AGE_SECONDS = GUEST_CART_RETENTION_DAYS * 24 * 60 * 60;

const TOKEN_BYTES = 32;
/** base64url of 32 bytes: 43 characters, nothing else. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const SIGNATURE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export const newGuestToken = () => randomBytes(TOKEN_BYTES).toString("base64url");

const signature = (token: string, secret: string) =>
  createHmac("sha256", secret).update(token).digest("base64url");

/** The cookie value for a token. */
export const signGuestToken = (token: string, secret: string) =>
  `${token}.${signature(token, secret)}`;

/**
 * The token inside a cookie value, or null when the value is malformed or its signature
 * doesn't match (compared in constant time).
 */
export function verifyGuestCookie(value: string | undefined, secret: string): string | null {
  if (!value) return null;
  const [token, sig, ...rest] = value.split(".");
  if (rest.length > 0 || !token || !sig) return null;
  if (!TOKEN_PATTERN.test(token) || !SIGNATURE_PATTERN.test(sig)) return null;
  const expected = Buffer.from(signature(token, secret));
  const given = Buffer.from(sig);
  return given.length === expected.length && timingSafeEqual(given, expected) ? token : null;
}

/** What the database stores: SHA-256 (hex) of the token. */
export const hashGuestToken = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * One cookie's value from a `Cookie` header (Express 5 doesn't parse cookies, and one
 * cookie doesn't justify a dependency). The first occurrence wins, like browsers send
 * the most specific path first.
 */
export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1 || part.slice(0, eq).trim() !== name) continue;
    const raw = part.slice(eq + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

/** Cookie attributes: httpOnly, SameSite=Lax, Secure in production, scoped to the API. */
export function guestCookieOptions(production: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: production,
    path: GUEST_CART_COOKIE_PATH,
    maxAge: GUEST_CART_MAX_AGE_SECONDS * 1000,
  };
}
