import { z } from "zod";

/**
 * Validated once at startup. A bad value stops the API with a message that names the
 * variable but never prints its value. Template: apps/api/.env.example (script-only
 * variables aren't listed here).
 */

/** `KEY=` in a .env file arrives as ""; treat it as unset so defaults apply. */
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

/** Scheme, host and port only, no trailing slash. */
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

/** Comma-separated. */
const originList = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean),
  )
  .pipe(z.array(origin).min(1));

const LOCAL_WEB_ORIGIN = "http://localhost:3000";

const fields = z.object({
  NODE_ENV: optional(z.enum(["development", "test", "production"])).default("development"),
  PORT: optional(port).default(4000),
  /** Defaults to `debug` in development, `silent` in tests, `info` otherwise. */
  LOG_LEVEL: optional(z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])),

  /** Pooled connection (Neon's pooled string in production). */
  DATABASE_URL: required(postgresUrl),
  /** Migrations only (prisma.config.ts). */
  DIRECT_DATABASE_URL: optional(postgresUrl),
  REDIS_URL: required(urlWithProtocol(["redis:", "rediss:"], "redis://localhost:6379")),

  /** Mailpit locally (http://localhost:8025). Unused with Resend. */
  SMTP_HOST: required(z.string({ error: "is required" }).min(1)),
  SMTP_PORT: required(port),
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

  /** Both or neither. Without them, "Continue with Google" explains it's unavailable. */
  GOOGLE_CLIENT_ID: optional(
    z.string().regex(/\.apps\.googleusercontent\.com$/, {
      error: "must end in .apps.googleusercontent.com",
    }),
  ),
  GOOGLE_CLIENT_SECRET: optional(z.string().min(10)),
  /**
   * Must match the OAuth client's "Authorised redirect URIs" exactly. Required in
   * production with Google; defaults to the local callback.
   */
  GOOGLE_REDIRECT_URI: optional(z.url({ protocol: /^https?$/ })),

  /** Defaults to apps/api/models. */
  EMBEDDING_MODELS_DIR: optional(z.string().min(1)),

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
});

const DEV_EMAIL_FROM = "Shelfwise <orders@shelfwise.test>";

/** Production refuses to start without its own value. */
const DEV_JWT_ACCESS_SECRET = "shelfwise-local-development-access-token-secret";

/** Production refuses to start without its own value. */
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

/** Throws InvalidEnvError listing every problem by name, never by value. */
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
