import { API_PREFIX, COOKIES, REFRESH_TOKEN_TTL_DAYS } from "@shelfwise/shared";
import type { CookieOptions, Request, Response } from "express";

import { readCookie } from "../../common/cookies.js";

export const REFRESH_COOKIE = COOKIES.refresh;
export const REFRESH_COOKIE_PATH = `${API_PREFIX}/auth`;

/**
 * SameSite=Lax works because the website and API share a parent domain, so they're the
 * same site (docs/DEPLOYMENT.md "Domains and the auth cookie").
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
