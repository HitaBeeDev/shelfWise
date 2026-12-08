import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { COOKIES, GUEST_CART_RETENTION_DAYS } from "@shelfwise/shared";

/*
 * `<token>.<signature>`. The signature lets the API refuse forged cookies before touching
 * the database. Only the token's hash is stored, so a database leak doesn't hand out
 * working cart cookies.
 */

export const GUEST_CART_COOKIE = COOKIES.guestCart;
export const GUEST_CART_COOKIE_PATH = "/api/v1";
/**
 */
export const GUEST_CART_MAX_AGE_SECONDS = GUEST_CART_RETENTION_DAYS * 24 * 60 * 60;

const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const SIGNATURE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export const newGuestToken = () => randomBytes(TOKEN_BYTES).toString("base64url");

const signature = (token: string, secret: string) =>
  createHmac("sha256", secret).update(token).digest("base64url");

export const signGuestToken = (token: string, secret: string) =>
  `${token}.${signature(token, secret)}`;

/**
 * Constant-time signature check.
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

export const hashGuestToken = (token: string) => createHash("sha256").update(token).digest("hex");

export { readCookie } from "../../common/cookies.js";

export function guestCookieOptions(production: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: production,
    path: GUEST_CART_COOKIE_PATH,
    maxAge: GUEST_CART_MAX_AGE_SECONDS * 1000,
  };
}
