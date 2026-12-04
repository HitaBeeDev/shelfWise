/** Shown on the page; change it whenever the policy changes. */
export const PRIVACY_LAST_UPDATED = "4 December 2026";
export const PRIVACY_LAST_UPDATED_DE = "4. Dezember 2026";

/**
 * Every service that processes visitors' data for us (Art. 28 GDPR), as the privacy policy
 * names them. `name` matches the processor register in docs/PRIVACY.md (entity, DPA,
 * transfer basis, retention); a test checks both list the same ones.
 *
 * Production runs without Stripe (PAYMENT_PROVIDER=demo in render.yaml) and without Sentry
 * (no NEXT_PUBLIC_SENTRY_DSN on Vercel). Switching either on means adding it here, to
 * docs/PRIVACY.md and to the privacy policy's text.
 */
export const PROCESSORS = [
  { name: "Vercel Inc.", brand: "Vercel" },
  { name: "Render Services, Inc.", brand: "Render" },
  { name: "Databricks, Inc. (Neon)", brand: "Neon" },
  { name: "Upstash, Inc.", brand: "Upstash" },
  { name: "Resend (Plus Five Five, Inc.)", brand: "Resend" },
  { name: "Google Ireland Limited", brand: "Google" },
] as const;
