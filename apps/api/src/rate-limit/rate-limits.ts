import type { EndpointName } from "@shelfwise/shared";

import { contractRouteFor } from "../common/contract-route.js";

/**
 * One tier per route so each request costs one Redis command (Upstash quota). Budgets are
 * per route, so logins and registrations don't share one.
 *
 * - auth: anything brute-forceable or that sends email. Gift card codes are bearer
 *   secrets, so code checks live here too.
 * - search: every query embeds its text on the API's CPU.
 * - checkout: each attempt reserves stock and creates a PaymentIntent (card testing).
 */
export const RATE_LIMIT_TIERS = {
  auth: { limit: 10, ttlMs: 60_000 },
  search: { limit: 30, ttlMs: 60_000 },
  checkout: { limit: 5, ttlMs: 60_000 },
  default: { limit: 120, ttlMs: 60_000 },
} as const;

export type RateLimitTier = keyof typeof RATE_LIMIT_TIERS;

/** Contract names, so a typo fails type-checking. */
export const ROUTE_TIERS: Partial<Record<EndpointName, RateLimitTier>> = {
  "auth.register": "auth",
  "auth.login": "auth",
  "auth.demo": "auth",
  "auth.resetDemo": "auth",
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
  // Open to guests and emails staff.
  "support.create": "auth",
};

/**
 * Stripe's webhook is signed, and a 429 would only make Stripe retry and delay payments.
 */
export const EXEMPT_ROUTES: readonly EndpointName[] = [
  "payments.webhook",
  "health.live",
  "health.ready",
];

/**
 * Null when exempt. A controller route missing from the contract gets the default tier.
 */
export function tierFor(method: string, routePath: string): RateLimitTier | null {
  const name = contractRouteFor(method, routePath)?.name;
  if (name === undefined) return "default";
  if (EXEMPT_ROUTES.includes(name)) return null;
  return ROUTE_TIERS[name] ?? "default";
}
