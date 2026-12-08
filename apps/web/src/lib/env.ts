/** Origin of the Shelfwise API. Inlined at build time, so it is safe in the browser. */
export const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(
  /\/$/,
  "",
);

export const API_BASE_URL = `${API_ORIGIN}/api/v1`;

/** Public origin of the web app: canonical URLs, Open Graph, JSON-LD. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

/**
 * Test mode only: a live key is ignored, so checkout can never take real money.
 */
export const STRIPE_PUBLISHABLE_KEY = stripeTestKey(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);

/** The key if it is a test-mode publishable key (`pk_test_…`), else null. */
export function stripeTestKey(value: string | undefined): string | null {
  return value?.startsWith("pk_test_") ? value : null;
}
