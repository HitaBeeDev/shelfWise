const trim = (url: string) => url.replace(/\/$/, "");

/** Where the browser reaches the API. Inlined at build time. */
const PUBLIC_API_ORIGIN = trim(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000");

/**
 * Origin of the Shelfwise API. The website's server calls it directly (API_URL); in the
 * browser it may be the website's own address, passed on to the API by netlify.toml so the
 * sign-in cookie is first-party.
 */
export const API_ORIGIN =
  typeof window === "undefined" && process.env.API_URL
    ? trim(process.env.API_URL)
    : PUBLIC_API_ORIGIN;

export const API_BASE_URL = `${API_ORIGIN}/api/v1`;

/** Public origin of the web app: canonical URLs, Open Graph, JSON-LD. */
export const SITE_URL = trim(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");

/**
 * The hosted demo: no API and no database. The website answers its own catalog reads from
 * a file, and the visitor's browser keeps their cart, account and orders (src/mocks).
 */
export const STANDALONE = process.env.NEXT_PUBLIC_STANDALONE === "true";

/**
 * The browser reaches the API through the website's address (or is the API itself). That
 * can't hold a WebSocket, so the admin feed polls (src/lib/use-order-feed/poll-order-feed.ts).
 */
export const API_PROXIED = STANDALONE || PUBLIC_API_ORIGIN === SITE_URL;

/**
 * Test mode only: a live key is ignored, so checkout can never take real money.
 */
export const STRIPE_PUBLISHABLE_KEY = stripeTestKey(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);

/** The key if it is a test-mode publishable key (`pk_test_…`), else null. */
export function stripeTestKey(value: string | undefined): string | null {
  return value?.startsWith("pk_test_") ? value : null;
}
