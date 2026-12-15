const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

/**
 * Sends an error to Sentry. The SDK is loaded only when a DSN is set, and only once
 * something goes wrong, so it never weighs on a page that works.
 */
export function reportError(error: unknown) {
  if (!dsn) return;
  void import("@sentry/nextjs").then((Sentry) => Sentry.captureException(error));
}
