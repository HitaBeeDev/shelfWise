import { API_PREFIX, COOKIES, REFRESH_TOKEN_TTL_DAYS } from "@shelfwise/shared";
import type { CookieOptions, Request, Response } from "express";

import { readCookie } from "../../common/cookies.js";

export const REFRESH_COOKIE = COOKIES.refresh;
/** Only the auth routes ever see it (refresh, logout), not every API request. */
export const REFRESH_COOKIE_PATH = `${API_PREFIX}/auth`;

/**
 * ★ The refresh cookie (CHECKLIST 10.1 / 10.3, docs/DEPLOYMENT.md "Domains and the auth
 * cookie"): httpOnly (no script reads it), Secure in production, SameSite=Lax, host-only
 * on the API's own domain, 7 days. The website and the API share one parent domain
 * (shop.example + api.example), so they are the same site: a Lax cookie travels with the
 * website's credentialed requests to the API, and browsers don't treat it as third-party.
 * Locally both are localhost (ports don't matter for "site").
 */
export function refreshCookieOptions(production: boolean): CookieOptions {
  return {
    httpOnly: true,
    secure: production,
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
    maxAge: REFRESH_TOKEN_TTL_DAYS * 86_400_000,
  };
}

export const readRefreshCookie = (req: Request) => readCookie(req.headers.cookie, REFRESH_COOKIE);

export function setRefreshCookie(res: Response, token: string, production: boolean): void {
  res.cookie(REFRESH_COOKIE, token, refreshCookieOptions(production));
}

export function clearRefreshCookie(res: Response, production: boolean): void {
  const { maxAge: _maxAge, ...options } = refreshCookieOptions(production);
  res.clearCookie(REFRESH_COOKIE, options);
}
