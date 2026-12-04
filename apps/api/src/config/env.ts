import { z } from "zod";

/**
 * Every environment variable the API reads, validated once at startup (CHECKLIST 9).
 * A missing or invalid value stops the API before it serves anything, with a message
 * that names the variable but never prints its value (these are secrets).
 *
 * Template: apps/api/.env.example. Variables only scripts use (seed, Prisma CLI) are not
 * here.
 */

/** `KEY=` in a .env file arrives as "": treat it as not set, so defaults and `.optional()` apply. */
const unset = (value: unknown) => (value === "" ? undefined : value);
const optional = <T extends z.ZodType>(schema: T) => z.preprocess(unset, schema.optional());
const required = <T extends z.ZodType>(schema: T) => z.preprocess(unset, schema);

const port = z.coerce.number().int().min(1).max(65_535);

const urlWithProtocol = (protocols: string[], example: string) =>
  z.string({ error: "is required" }).refine(
    (value) => {
      try {
        return protocols.includes(new URL(value).protocol);
      } catch {
        return false;
      }
    },
    { error: `must be a ${protocols.map((p) => `${p}//`).join(" or ")} URL, e.g. ${example}` },
  );

const postgresUrl = urlWithProtocol(
  ["postgres:", "postgresql:"],
  "postgresql://user:password@localhost:5432/shelfwise",
);

/** One origin: scheme + host (+ port), nothing after it. `http://localhost:3000`, not `…/`. */
const origin = z.string().refine(
  (value) => {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) && url.origin === value;
    } catch {
      return false;
    }
  },
  { error: "must be origins like https://shelfwise.example (no path, no trailing slash)" },
);

/** `"https://a.example, https://b.example"` → both, each checked as an origin. */
const originList = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean),
  )
  .pipe(z.array(origin).min(1));

/** The Next.js dev server; the only origin a local API needs to answer. */
const LOCAL_WEB_ORIGIN = "http://localhost:3000";

const fields = z.object({
  NODE_ENV: optional(z.enum(["development", "test", "production"])).default("development"),
  PORT: optional(port).default(4000),
  /** Pino level. Unset: `debug` in development, `silent` in tests, `info` otherwise. */
  LOG_LEVEL: optional(z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])),

  /** Pooled connection the app uses (Neon's pooled string in production). */
  DATABASE_URL: required(postgresUrl),
  /** Direct connection for migrations only (prisma.config.ts); optional locally. */
  DIRECT_DATABASE_URL: optional(postgresUrl),
  REDIS_URL: required(urlWithProtocol(["redis:", "rediss:"], "redis://localhost:6379")),

  /** Mailpit locally (catches every email; http://localhost:8025). Unused with Resend. */
  SMTP_HOST: required(z.string({ error: "is required" }).min(1)),
  SMTP_PORT: required(port),
  /**
   * Who gets the shop's alerts (low stock, sold out at payment, stuck captures). Required
   * in production; locally admin@shelfwise.test (Mailpit).
   */
  ADMIN_EMAIL: optional(z.email({ error: "must be an email address" })),
  /**
   * Resend's API key: when set, email goes out through Resend's HTTP API instead of SMTP
   * (src/mail/mail-transport.ts). Required in production; unset locally (Mailpit).
   */
  RESEND_API_KEY: optional(z.string().startsWith("re_", { error: "must start with re_" })),
  /**
   * The sender, `Name <address>`. In production an address on the domain verified in
   * Resend; locally a placeholder Mailpit accepts.
   */
  EMAIL_FROM: optional(
    z.string().regex(/^[^<>]+ <[^\s@<>]+@[^\s@<>]+>$/, {
      error: "must look like Shelfwise <orders@example.com>",
    }),
  ),

  /**
   * Stripe in TEST mode only: real money is out of scope (DECISIONS), so a live key is
   * refused outright. Optional until the payments module uses them.
   */
  STRIPE_SECRET_KEY: optional(
    z.string().regex(/^(?:sk|rk)_test_/, {
      error: "must be a test-mode key (sk_test_…), never a live one",
    }),
  ),
  STRIPE_WEBHOOK_SECRET: optional(
    z.string().startsWith("whsec_", { error: "must start with whsec_" }),
  ),
  /**
   * Who takes payments (CHECKLIST 25.8): `stripe` (test mode, the Payment Element and
   * webhooks) or `demo`, a simulated provider inside the app (cards with 3-D Secure,
   * PayPal, Apple Pay / Google Pay, SEPA, Klarna, gift cards) that feeds the same webhook
   * handlers. Default: `stripe` when STRIPE_SECRET_KEY is set, else `demo`.
   */
  PAYMENT_PROVIDER: optional(z.enum(["stripe", "demo"])),

  /**
   * `cloudinary://<api_key>:<api_secret>@<cloud_name>`, copied from the Cloudinary console.
   * Optional: without it `POST /admin/uploads/sign` answers 503 and covers come from
   * Open Library only.
   */
  CLOUDINARY_URL: optional(
    z.string().regex(/^cloudinary:\/\/[^:@/\s]+:[^:@/\s]+@[a-z0-9_-]+$/i, {
      error: "must look like cloudinary://<api_key>:<api_secret>@<cloud_name>",
    }),
  ),

  /**
   * Sent in the User-Agent of every Open Library request (live catalog, search, the
   * admin's ISBN lookup), as Open Library asks of identified clients (docs/DATA_SOURCES.md;
   * 3 requests/s instead of 1). Optional: without it requests are unidentified and the
   * shared rate limiter spaces them 1 s apart.
   */
  OPEN_LIBRARY_CONTACT_EMAIL: optional(z.email({ error: "must be an email address" })),

  /**
   * Live discovery from Open Library (docs/DECISIONS.md D11): catalog pages, search and
   * book pages read Open Library's Search API, user-driven and cached. "false" serves the
   * catalog from Postgres only (books already saved). Default: on, except under tests,
   * which must never reach Open Library.
   */
  OPEN_LIBRARY_LIVE: optional(z.enum(["true", "false"])).transform((v) =>
    v === undefined ? undefined : v === "true",
  ),

  /**
   * Bull Board at `/admin/queues` (CHECKLIST 15), behind HTTP Basic auth with these two.
   * Both unset: the board isn't mounted at all (404), so it's off unless asked for.
   */
  BULL_BOARD_USER: optional(z.string().min(3)),
  BULL_BOARD_PASSWORD: optional(
    z.string().min(32, { error: "must be at least 32 characters (openssl rand -base64 32)" }),
  ),

  /**
   * "Continue with Google" (CHECKLIST 10.2), from the OAuth client in Google Cloud
   * (Google Auth Platform → Clients). Both or neither; without them the button sends the
   * reader back to the sign-in page with a note.
   */
  GOOGLE_CLIENT_ID: optional(
    z.string().regex(/\.apps\.googleusercontent\.com$/, {
      error: "must end in .apps.googleusercontent.com",
    }),
  ),
  GOOGLE_CLIENT_SECRET: optional(z.string().min(10)),
  /**
   * Where Google sends the reader back: this API's `/api/v1/auth/google/callback`, exactly
   * as listed under the client's "Authorised redirect URIs". Unset locally:
   * http://localhost:{PORT}/api/v1/auth/google/callback. Required in production with Google.
   */
  GOOGLE_REDIRECT_URI: optional(z.url({ protocol: /^https?$/ })),

  /** Where the embedding model files are; defaults to apps/api/models. */
  EMBEDDING_MODELS_DIR: optional(z.string().min(1)),

  /**
   * Where the website runs: the only origins CORS lets call the API from a browser
   * (src/app.setup.ts). Comma-separated for more than one (production + a staging site).
   * Required in production; locally it defaults to the Next.js dev server.
   */
  WEB_ORIGIN: optional(originList),
  /**
   * Shared with the web app: the API sends it to `POST {WEB_ORIGIN}/api/revalidate` after
   * admin writes so cached pages refresh. Required in production (stale book pages
   * otherwise); unset locally, the call is skipped.
   */
  REVALIDATE_SECRET: optional(z.string().min(32, { error: "must be at least 32 characters" })),
  /**
   * Signs the guest cart cookie (HMAC-SHA256), so a forged or edited cookie is refused
   * before any database lookup. Changing it signs every guest out of their cart. Also
   * derives the refresh-token rotation key (SessionStore): changing it only fails the
   * refreshes inside a 30 s grace window at that moment.
   * Required in production; locally a fixed development value is used.
   */
  COOKIE_SECRET: optional(z.string().min(32, { error: "must be at least 32 characters" })),
  /**
   * Signs the 15-minute access tokens (JWT, HS256, AccessTokens). Changing it signs every
   * admin out of the live feed and every user out until their next refresh. Required in
   * production; locally a fixed development value is used.
   */
  JWT_ACCESS_SECRET: optional(z.string().min(32, { error: "must be at least 32 characters" })),
  /**
   * Channel prefix of the admin live feed's Redis pub/sub (Socket.IO Redis adapter in the
   * API, emitter in the worker). Pub/sub ignores the Redis database number, so two
   * deployments sharing one Redis (staging + production) need different values; the e2e
   * tests use their own. Default `socket.io`.
   */
  SOCKET_IO_REDIS_KEY: optional(z.string().regex(/^[\w.:-]{1,64}$/)).default("socket.io"),
  /**
   * How many proxies in front of the API append to X-Forwarded-For (Express `trust
   * proxy`), so the rate limiter sees the client's IP and not the proxy's. 0 locally.
   * Render appends to the header instead of replacing it: a too-high value trusts an IP
   * the client wrote itself (docs/DEPLOYMENT.md, "Rate limits: the client IP").
   */
  TRUST_PROXY_HOPS: optional(z.coerce.number().int().min(0).max(5)).default(0),
  /**
   * Shared with the web app's server (apps/web, `INTERNAL_API_SECRET`): its server-side
   * catalog reads send it in `x-internal-secret` and skip the rate limits, because they
   * all come from a few Vercel IPs. Required in production; unset locally.
   */
  INTERNAL_API_SECRET: optional(z.string().min(32, { error: "must be at least 32 characters" })),
});

/** Local only (Mailpit accepts any sender); production requires EMAIL_FROM. */
const DEV_EMAIL_FROM = "Shelfwise <orders@shelfwise.test>";

/** Local only: production refuses to start without its own JWT_ACCESS_SECRET. */
const DEV_JWT_ACCESS_SECRET = "shelfwise-local-development-access-token-secret";

/** Local only: production refuses to start without its own COOKIE_SECRET. */
const DEV_COOKIE_SECRET = "shelfwise-local-development-cookie-secret";

export const envSchema = fields
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production" && env.WEB_ORIGIN === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["WEB_ORIGIN"],
        message: "is required in production (the website's origin, e.g. https://shelfwise.example)",
      });
    }
    if (env.NODE_ENV === "production" && env.COOKIE_SECRET === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["COOKIE_SECRET"],
        message: "is required in production (e.g. openssl rand -base64 48)",
      });
    }
    if ((env.BULL_BOARD_USER === undefined) !== (env.BULL_BOARD_PASSWORD === undefined)) {
      ctx.addIssue({
        code: "custom",
        path: [env.BULL_BOARD_USER === undefined ? "BULL_BOARD_USER" : "BULL_BOARD_PASSWORD"],
        message: "is needed too: set both BULL_BOARD_USER and BULL_BOARD_PASSWORD, or neither",
      });
    }
    if (env.NODE_ENV === "production" && env.RESEND_API_KEY === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["RESEND_API_KEY"],
        message: "is required in production (customers' order emails go out through Resend)",
      });
    }
    if (env.NODE_ENV === "production" && env.ADMIN_EMAIL === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["ADMIN_EMAIL"],
        message: "is required in production (where low-stock and payment alerts go)",
      });
    }
    if (env.NODE_ENV === "production" && env.EMAIL_FROM === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_FROM"],
        message: "is required in production (an address on the domain verified in Resend)",
      });
    }
    if (env.NODE_ENV === "production" && env.JWT_ACCESS_SECRET === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["JWT_ACCESS_SECRET"],
        message: "is required in production (e.g. openssl rand -base64 48)",
      });
    }
    if (env.NODE_ENV === "production" && env.INTERNAL_API_SECRET === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["INTERNAL_API_SECRET"],
        message:
          "is required in production (the same value as on the web app, or its pages share one rate limit)",
      });
    }
    if ((env.GOOGLE_CLIENT_ID === undefined) !== (env.GOOGLE_CLIENT_SECRET === undefined)) {
      ctx.addIssue({
        code: "custom",
        path: [env.GOOGLE_CLIENT_ID === undefined ? "GOOGLE_CLIENT_ID" : "GOOGLE_CLIENT_SECRET"],
        message: "is required with the other Google setting (set both or neither)",
      });
    }
    if (
      env.NODE_ENV === "production" &&
      env.GOOGLE_CLIENT_ID !== undefined &&
      env.GOOGLE_REDIRECT_URI === undefined
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["GOOGLE_REDIRECT_URI"],
        message: "is required in production when Google sign-in is set up",
      });
    }
    if (env.NODE_ENV === "production" && env.REVALIDATE_SECRET === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["REVALIDATE_SECRET"],
        message: "is required in production (the same value as on the web app)",
      });
    }
  })
  .transform((env) => ({
    ...env,
    WEB_ORIGIN: env.WEB_ORIGIN ?? [LOCAL_WEB_ORIGIN],
    GOOGLE_REDIRECT_URI:
      env.GOOGLE_REDIRECT_URI ?? `http://localhost:${env.PORT}/api/v1/auth/google/callback`,
    COOKIE_SECRET: env.COOKIE_SECRET ?? DEV_COOKIE_SECRET,
    JWT_ACCESS_SECRET: env.JWT_ACCESS_SECRET ?? DEV_JWT_ACCESS_SECRET,
    EMAIL_FROM: env.EMAIL_FROM ?? DEV_EMAIL_FROM,
    ADMIN_EMAIL: env.ADMIN_EMAIL ?? "admin@shelfwise.test",
    PAYMENT_PROVIDER: env.PAYMENT_PROVIDER ?? (env.STRIPE_SECRET_KEY ? "stripe" : "demo"),
  }));

export type Env = z.infer<typeof envSchema>;

export class InvalidEnvError extends Error {
  constructor(readonly problems: string[]) {
    super(`Invalid environment:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "InvalidEnvError";
  }
}

/** Validated, typed env, or InvalidEnvError listing every problem (names only, no values). */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;
  throw new InvalidEnvError(
    result.error.issues.map((issue) => {
      const name = issue.path.join(".") || "(env)";
      const message =
        issue.code === "invalid_type" && issue.input === undefined ? "is required" : issue.message;
      return `${name} ${message}`;
    }),
  );
}
