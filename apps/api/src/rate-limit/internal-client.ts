import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

import type { Request } from "express";

export const INTERNAL_SECRET_HEADER = "x-internal-secret";
/**
 * Lets the web server name the visitor behind an uncached search, so that visitor is
 * limited as if they had called the API directly. Trusted only with the secret.
 */
export const CLIENT_IP_HEADER = "x-client-ip";

export function isInternal(req: Request, secret: string | undefined): boolean {
  const sent = req.headers[INTERNAL_SECRET_HEADER];
  if (!secret || typeof sent !== "string") return false;
  const [a, b] = [Buffer.from(sent), Buffer.from(secret)];
  return a.length === b.length && timingSafeEqual(a, b);
}

export function forwardedClient(req: Request, secret: string | undefined): string | null {
  const ip = req.headers[CLIENT_IP_HEADER];
  if (typeof ip !== "string" || isIP(ip) === 0) return null;
  return isInternal(req, secret) ? ip : null;
}
