import { z } from "zod";

import { accessFields } from "./env-access-fields.js";
import { validateEnvConstraints } from "./env-constraints.js";
import { integrationFields } from "./env-integration-fields.js";
import { runtimeFields } from "./env-runtime-fields.js";

const LOCAL_WEB_ORIGIN = "http://localhost:3000";
const DEV_EMAIL_FROM = "Shelfwise <orders@shelfwise.test>";

/** Production refuses to start without its own value. */
const DEV_JWT_ACCESS_SECRET = "shelfwise-local-development-access-token-secret";

/** Production refuses to start without its own value. */
const DEV_COOKIE_SECRET = "shelfwise-local-development-cookie-secret";

export const envSchema = z
  .object({ ...runtimeFields, ...integrationFields, ...accessFields })
  .superRefine(validateEnvConstraints)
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
