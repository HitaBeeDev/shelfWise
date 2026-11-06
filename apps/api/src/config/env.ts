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

export const envSchema = z.object({
  NODE_ENV: optional(z.enum(["development", "test", "production"])).default("development"),
  PORT: optional(port).default(4000),
  /** Pino level. Unset: `debug` in development, `silent` in tests, `info` otherwise. */
  LOG_LEVEL: optional(z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])),

  /** Pooled connection the app uses (Neon's pooled string in production). */
  DATABASE_URL: required(postgresUrl),
  /** Direct connection for migrations only (prisma.config.ts); optional locally. */
  DIRECT_DATABASE_URL: optional(postgresUrl),
  REDIS_URL: required(urlWithProtocol(["redis:", "rediss:"], "redis://localhost:6379")),

  SMTP_HOST: required(z.string({ error: "is required" }).min(1)),
  SMTP_PORT: required(port),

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

  /** Where the embedding model files are; defaults to apps/api/models. */
  EMBEDDING_MODELS_DIR: optional(z.string().min(1)),
});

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
