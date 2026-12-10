import { z } from "zod";

import { optional, originList } from "./env-values.js";

export const accessFields = {
  /** The only origins CORS allows. Required in production. */
  WEB_ORIGIN: optional(originList),
  /**
   * Shared with the web app, which refreshes cached pages after admin writes. Required in
   * production; unset locally, revalidation is skipped.
   */
  REVALIDATE_SECRET: optional(z.string().min(32, { error: "must be at least 32 characters" })),
  /**
   * Signs the guest cart cookie, so forged cookies are refused before any database lookup,
   * and derives the refresh-token rotation key. Rotating it drops every guest cart.
   * Required in production.
   */
  COOKIE_SECRET: optional(z.string().min(32, { error: "must be at least 32 characters" })),
  /** Rotating it invalidates every access token until the next refresh. Required in production. */
  JWT_ACCESS_SECRET: optional(z.string().min(32, { error: "must be at least 32 characters" })),
  /**
   * Pub/sub ignores the Redis database number, so deployments sharing one Redis need
   * different prefixes for the admin live feed.
   */
  SOCKET_IO_REDIS_KEY: optional(z.string().regex(/^[\w.:-]{1,64}$/)).default("socket.io"),
  /**
   * Express `trust proxy` hops, so the rate limiter sees the client IP. Render appends to
   * X-Forwarded-For, so a value too high trusts an IP the client wrote itself
   * (docs/DEPLOYMENT.md, "Rate limits: the client IP").
   */
  TRUST_PROXY_HOPS: optional(z.coerce.number().int().min(0).max(5)).default(0),
  /**
   * Lets the web server's catalog reads skip rate limits: they all come from a few Vercel
   * IPs. Required in production.
   */
  INTERNAL_API_SECRET: optional(z.string().min(32, { error: "must be at least 32 characters" })),
};
