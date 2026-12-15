import { z } from "zod";

import { optional, port, required } from "./env-values.js";

export const integrationFields = {
  /** Mailpit locally (http://localhost:8025). Unused with Resend. */
  SMTP_HOST: required(z.string({ error: "is required" }).min(1)),
  SMTP_PORT: required(port),
  /**
   * "true" sends no email at all: each one is logged instead. For a deployment without a
   * mail service (the Vercel demo); Resend and its addresses are then not required.
   */
  EMAIL_OFF: optional(z.enum(["true", "false"])).transform((v) => v === "true"),
  /** Receives low-stock, sold-out and stuck-capture alerts. Required in production. */
  ADMIN_EMAIL: optional(z.email({ error: "must be an email address" })),
  /** When set, mail goes through Resend's HTTP API instead of SMTP. Required in production. */
  RESEND_API_KEY: optional(z.string().startsWith("re_", { error: "must start with re_" })),
  /** `Name <address>`; in production on the domain verified in Resend. */
  EMAIL_FROM: optional(
    z.string().regex(/^[^<>]+ <[^\s@<>]+@[^\s@<>]+>$/, {
      error: "must look like Shelfwise <orders@example.com>",
    }),
  ),

  /** Test mode only: live keys are refused because real money is out of scope (DECISIONS). */
  STRIPE_SECRET_KEY: optional(
    z.string().regex(/^(?:sk|rk)_test_/, {
      error: "must be a test-mode key (sk_test_…), never a live one",
    }),
  ),
  STRIPE_WEBHOOK_SECRET: optional(
    z.string().startsWith("whsec_", { error: "must start with whsec_" }),
  ),
  /**
   * `demo` is a simulated in-app provider that feeds the same webhook handlers as Stripe.
   * Defaults to `stripe` when STRIPE_SECRET_KEY is set, else `demo`.
   */
  PAYMENT_PROVIDER: optional(z.enum(["stripe", "demo"])),

  /**
   * `cloudinary://<api_key>:<api_secret>@<cloud_name>`. Without it uploads answer 503 and
   * covers come from Open Library only.
   */
  CLOUDINARY_URL: optional(
    z.string().regex(/^cloudinary:\/\/[^:@/\s]+:[^:@/\s]+@[a-z0-9_-]+$/i, {
      error: "must look like cloudinary://<api_key>:<api_secret>@<cloud_name>",
    }),
  ),

  /**
   * Goes in the User-Agent of Open Library requests. Identified clients get 3 requests/s
   * instead of 1 (docs/DATA_SOURCES.md).
   */
  OPEN_LIBRARY_CONTACT_EMAIL: optional(z.email({ error: "must be an email address" })),

  /**
   * Live discovery from Open Library (D11). "false" serves only books already in Postgres.
   * Off under tests, which must never reach Open Library.
   */
  OPEN_LIBRARY_LIVE: optional(z.enum(["true", "false"])).transform((v) =>
    v === undefined ? undefined : v === "true",
  ),

  /** Basic auth for Bull Board at `/admin/queues`. Unset, the board isn't mounted at all. */
  BULL_BOARD_USER: optional(z.string().min(3)),
  BULL_BOARD_PASSWORD: optional(
    z.string().min(32, { error: "must be at least 32 characters (openssl rand -base64 32)" }),
  ),

  /**
   * "true" runs queued jobs in this process right after the request instead of handing them
   * to BullMQ's worker: for a serverless deployment, which has no worker (src/serverless.ts).
   */
  JOBS_INLINE: optional(z.enum(["true", "false"])).transform((v) => v === "true"),

  /** Defaults to apps/api/models. */
  EMBEDDING_MODELS_DIR: optional(z.string().min(1)),
};
