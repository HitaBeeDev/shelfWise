import type { EndpointName } from "@shelfwise/shared";

import { contractRouteFor } from "../common/contract-route.js";

/**
 * ★ Rate limits per client IP (CHECKLIST 16). Every route gets exactly one tier, so each
 * request costs one Redis command (Upstash quota). Counted per route: 10 logins and 10
 * registrations a minute are separate budgets.
 *
 * - auth: what can be brute-forced (passwords, reset tokens) or sends email.
 * - search: every query embeds its text on the API's CPU (free-tier instance).
 * - checkout: each attempt reserves stock and creates a Stripe PaymentIntent (card testing);
 *   the demo provider's confirm and gift card purchases too (card testing, CHECKLIST 25.8).
 * - gift card codes (balance check, wallet, checkout quote) are in the auth tier: a code is
 *   a bearer secret, and trying codes must stay slow.
 * - default: everything else; generous for browsing, stops scrapers and loops.
 */
export const RATE_LIMIT_TIERS = {
  auth: { limit: 10, ttlMs: 60_000 },
  search: { limit: 30, ttlMs: 60_000 },
  checkout: { limit: 5, ttlMs: 60_000 },
  default: { limit: 120, ttlMs: 60_000 },
} as const;

export type RateLimitTier = keyof typeof RATE_LIMIT_TIERS;

/** Routes not in the default tier. Contract names, so a typo fails type-checking. */
export const ROUTE_TIERS: Partial<Record<EndpointName, RateLimitTier>> = {
  "auth.register": "auth",
  "auth.login": "auth",
  "auth.google": "auth",
  "auth.googleCallback": "auth",
  "auth.verifyEmail": "auth",
  "auth.resendVerification": "auth",
  "auth.forgotPassword": "auth",
  "auth.resetPassword": "auth",
  "account.changePassword": "auth",
  "account.delete": "auth",
  "search.query": "search",
  "checkout.create": "checkout",
  "payments.demoConfirm": "checkout",
  "giftCards.purchase": "checkout",
  "giftCards.balance": "auth",
  "giftCards.addToWallet": "auth",
  "checkout.quote": "auth",
  // Sends an email to staff, open to guests (CHECKLIST 25.9 / 25.14).
  "support.create": "auth",
};

/**
 * Never limited: Stripe's webhook (signed, and Stripe retries on 429, delaying payments)
 * and the health checks (Render's own probes).
 */
export const EXEMPT_ROUTES: readonly EndpointName[] = [
  "payments.webhook",
  "health.live",
  "health.ready",
];

/**
 * The tier for a matched route (method + Express route pattern), or null when exempt.
 * Routes outside the contract (Bull Board, Swagger) aren't Nest controllers, so they
 * never get here; a controller route missing from the contract gets the default tier.
 */
export function tierFor(method: string, routePath: string): RateLimitTier | null {
  const name = contractRouteFor(method, routePath)?.name;
  if (name === undefined) return "default";
  if (EXEMPT_ROUTES.includes(name)) return null;
  return ROUTE_TIERS[name] ?? "default";
}
