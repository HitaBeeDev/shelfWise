import { InvalidEnvError, parseEnv } from "./env.js";

const valid = {
  DATABASE_URL: "postgresql://shelfwise:shelfwise@localhost:5432/shelfwise",
  REDIS_URL: "redis://localhost:6379",
  SMTP_HOST: "localhost",
  SMTP_PORT: "1025",
};

/** What production needs for email (src/mail): the Resend key and a verified sender. */
const mail = {
  RESEND_API_KEY: "re_test_123",
  EMAIL_FROM: "Shelfwise <orders@shelfwise.example>",
  ADMIN_EMAIL: "shop@shelfwise.example",
};

const problems = (env: Record<string, string | undefined>) => {
  try {
    parseEnv(env);
    return [];
  } catch (error) {
    if (error instanceof InvalidEnvError) return error.problems;
    throw error;
  }
};

describe("parseEnv", () => {
  it("accepts the local .env and fills defaults", () => {
    const env = parseEnv(valid);
    expect(env.NODE_ENV).toBe("development");
    expect(env.PORT).toBe(4000);
    expect(env.SMTP_PORT).toBe(1025);
    expect(env.STRIPE_SECRET_KEY).toBeUndefined();
    expect(env.WEB_ORIGIN).toEqual(["http://localhost:3000"]);
  });

  it("reads WEB_ORIGIN as a list of exact origins", () => {
    expect(
      parseEnv({
        ...valid,
        WEB_ORIGIN: "https://shelfwise.example, https://staging.shelfwise.example",
      }).WEB_ORIGIN,
    ).toEqual(["https://shelfwise.example", "https://staging.shelfwise.example"]);
    for (const bad of [
      "https://shelfwise.example/",
      "https://shelfwise.example/shop",
      "*",
      "shelfwise.example",
    ]) {
      expect(problems({ ...valid, WEB_ORIGIN: bad }), bad).toEqual([
        expect.stringMatching(/^WEB_ORIGIN\.?\d* must be origins like/),
      ]);
    }
  });

  it("requires WEB_ORIGIN in production, so the site isn't silently locked out", () => {
    const secret = "x".repeat(32);
    expect(
      problems({
        ...valid,
        NODE_ENV: "production",
        INTERNAL_API_SECRET: "i".repeat(32),
        JWT_ACCESS_SECRET: "j".repeat(32),
        ...mail,
        REVALIDATE_SECRET: secret,
        COOKIE_SECRET: secret,
      }),
    ).toEqual([expect.stringMatching(/^WEB_ORIGIN is required in production/)]);
    expect(
      parseEnv({
        ...valid,
        NODE_ENV: "production",
        INTERNAL_API_SECRET: "i".repeat(32),
        JWT_ACCESS_SECRET: "j".repeat(32),
        ...mail,
        WEB_ORIGIN: "https://shelfwise.example",
        REVALIDATE_SECRET: secret,
        COOKIE_SECRET: secret,
      }).WEB_ORIGIN,
    ).toEqual(["https://shelfwise.example"]);
  });

  it("treats KEY= (empty) as not set", () => {
    expect(parseEnv({ ...valid, STRIPE_SECRET_KEY: "", PORT: "" }).PORT).toBe(4000);
    expect(problems({ ...valid, DATABASE_URL: "" })).toEqual(["DATABASE_URL is required"]);
  });

  it("lists every problem at once", () => {
    expect(problems({})).toEqual([
      "DATABASE_URL is required",
      "REDIS_URL is required",
      "SMTP_HOST is required",
      "SMTP_PORT is required",
    ]);
  });

  it("checks URL protocols and ports", () => {
    expect(problems({ ...valid, DATABASE_URL: "mysql://localhost/db" })[0]).toMatch(
      /^DATABASE_URL must be a postgres/,
    );
    expect(problems({ ...valid, REDIS_URL: "localhost:6379" })).toEqual([
      "REDIS_URL must be a redis:// or rediss:// URL, e.g. redis://localhost:6379",
    ]);
    expect(problems({ ...valid, SMTP_PORT: "smtp" })).toHaveLength(1);
    expect(problems({ ...valid, PORT: "70000" })).toHaveLength(1);
    expect(problems({ ...valid, NODE_ENV: "staging" })).toHaveLength(1);
  });

  it("accepts Neon's and Upstash's URLs", () => {
    expect(
      problems({
        ...valid,
        DATABASE_URL:
          "postgresql://u:p@ep-x-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require",
        DIRECT_DATABASE_URL:
          "postgresql://u:p@ep-x.eu-central-1.aws.neon.tech/neondb?sslmode=require",
        REDIS_URL: "rediss://default:token@eu1-x.upstash.io:6379",
      }),
    ).toEqual([]);
  });

  it("refuses a live Stripe key: test mode only", () => {
    expect(problems({ ...valid, STRIPE_SECRET_KEY: "sk_test_51abc" })).toEqual([]);
    expect(problems({ ...valid, STRIPE_SECRET_KEY: "sk_live_51abc" })).toEqual([
      "STRIPE_SECRET_KEY must be a test-mode key (sk_test_…), never a live one",
    ]);
    expect(problems({ ...valid, STRIPE_WEBHOOK_SECRET: "secret" })).toHaveLength(1);
  });

  it("requires a long COOKIE_SECRET in production, and has a local fallback", () => {
    const secret = "x".repeat(32);
    expect(problems({ ...valid, COOKIE_SECRET: "short" })).toEqual([
      "COOKIE_SECRET must be at least 32 characters",
    ]);
    expect(
      problems({
        ...valid,
        NODE_ENV: "production",
        INTERNAL_API_SECRET: "i".repeat(32),
        JWT_ACCESS_SECRET: "j".repeat(32),
        ...mail,
        WEB_ORIGIN: "https://shelfwise.example",
        REVALIDATE_SECRET: secret,
      }),
    ).toEqual([expect.stringMatching(/^COOKIE_SECRET is required in production/)]);
    expect(parseEnv(valid).COOKIE_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(parseEnv({ ...valid, COOKIE_SECRET: secret }).COOKIE_SECRET).toBe(secret);
  });

  it("requires a long REVALIDATE_SECRET in production only", () => {
    const secret = "x".repeat(32);
    expect(problems({ ...valid, REVALIDATE_SECRET: "short" })).toEqual([
      "REVALIDATE_SECRET must be at least 32 characters",
    ]);
    expect(
      problems({
        ...valid,
        NODE_ENV: "production",
        INTERNAL_API_SECRET: "i".repeat(32),
        JWT_ACCESS_SECRET: "j".repeat(32),
        ...mail,
        WEB_ORIGIN: "https://shelfwise.example",
        COOKIE_SECRET: secret,
      }),
    ).toEqual([expect.stringMatching(/^REVALIDATE_SECRET is required in production/)]);
  });

  it("requires a long JWT_ACCESS_SECRET in production, and has a local fallback", () => {
    const secret = "x".repeat(32);
    expect(problems({ ...valid, JWT_ACCESS_SECRET: "short" })).toEqual([
      "JWT_ACCESS_SECRET must be at least 32 characters",
    ]);
    expect(
      problems({
        ...valid,
        NODE_ENV: "production",
        ...mail,
        WEB_ORIGIN: "https://shelfwise.example",
        COOKIE_SECRET: secret,
        REVALIDATE_SECRET: secret,
        INTERNAL_API_SECRET: secret,
      }),
    ).toEqual([expect.stringMatching(/^JWT_ACCESS_SECRET is required in production/)]);
    expect(parseEnv(valid).JWT_ACCESS_SECRET.length).toBeGreaterThanOrEqual(32);
  });

  it("requires a long INTERNAL_API_SECRET in production only, and reads TRUST_PROXY_HOPS", () => {
    const secret = "x".repeat(32);
    expect(problems({ ...valid, INTERNAL_API_SECRET: "short" })).toEqual([
      "INTERNAL_API_SECRET must be at least 32 characters",
    ]);
    expect(
      problems({
        ...valid,
        NODE_ENV: "production",
        ...mail,
        WEB_ORIGIN: "https://shelfwise.example",
        COOKIE_SECRET: secret,
        REVALIDATE_SECRET: secret,
        JWT_ACCESS_SECRET: secret,
      }),
    ).toEqual([expect.stringMatching(/^INTERNAL_API_SECRET is required in production/)]);
    expect(parseEnv(valid).TRUST_PROXY_HOPS).toBe(0);
    expect(parseEnv({ ...valid, TRUST_PROXY_HOPS: "1" }).TRUST_PROXY_HOPS).toBe(1);
    expect(problems({ ...valid, TRUST_PROXY_HOPS: "-1" })).toHaveLength(1);
  });

  it("requires Resend and a sender in production, and sends to Mailpit locally", () => {
    const secret = "x".repeat(32);
    const production = {
      ...valid,
      NODE_ENV: "production",
      INTERNAL_API_SECRET: "i".repeat(32),
      JWT_ACCESS_SECRET: "j".repeat(32),
      WEB_ORIGIN: "https://shelfwise.example",
      REVALIDATE_SECRET: secret,
      COOKIE_SECRET: secret,
    };
    expect(problems(production)).toEqual([
      expect.stringMatching(/^RESEND_API_KEY is required in production/),
      expect.stringMatching(/^ADMIN_EMAIL is required in production/),
      expect.stringMatching(/^EMAIL_FROM is required in production/),
    ]);
    expect(problems({ ...production, ...mail })).toEqual([]);
    // Locally: no Resend key (SMTP to Mailpit) and a placeholder sender.
    const local = parseEnv(valid);
    expect(local.RESEND_API_KEY).toBeUndefined();
    expect(local.EMAIL_FROM).toBe("Shelfwise <orders@shelfwise.test>");
    expect(local.ADMIN_EMAIL).toBe("admin@shelfwise.test");
    expect(problems({ ...valid, ADMIN_EMAIL: "shop" })).toEqual([
      "ADMIN_EMAIL must be an email address",
    ]);
    expect(problems({ ...valid, RESEND_API_KEY: "sk_123" })).toEqual([
      "RESEND_API_KEY must start with re_",
    ]);
    expect(problems({ ...valid, EMAIL_FROM: "orders@shelfwise.example" })).toEqual([
      "EMAIL_FROM must look like Shelfwise <orders@example.com>",
    ]);
  });

  it("takes the Bull Board login as a pair, with a long password", () => {
    const password = "p".repeat(32);
    expect(problems({ ...valid, BULL_BOARD_USER: "ops", BULL_BOARD_PASSWORD: password })).toEqual(
      [],
    );
    expect(problems({ ...valid, BULL_BOARD_USER: "ops" })).toEqual([
      "BULL_BOARD_PASSWORD is needed too: set both BULL_BOARD_USER and BULL_BOARD_PASSWORD, or neither",
    ]);
    expect(problems({ ...valid, BULL_BOARD_USER: "ops", BULL_BOARD_PASSWORD: "short" })).toEqual([
      "BULL_BOARD_PASSWORD must be at least 32 characters (openssl rand -base64 32)",
    ]);
    expect(parseEnv(valid).BULL_BOARD_USER).toBeUndefined(); // off by default
  });

  it("checks the shape of CLOUDINARY_URL", () => {
    expect(problems({ ...valid, CLOUDINARY_URL: "cloudinary://123:abc@my-cloud" })).toEqual([]);
    expect(problems({ ...valid, CLOUDINARY_URL: "https://api.cloudinary.com" })).toEqual([
      "CLOUDINARY_URL must look like cloudinary://<api_key>:<api_secret>@<cloud_name>",
    ]);
  });

  it("never puts a value in the error message", () => {
    const secret = "postgresql-but-not-a-url-hunter2";
    const error = (() => {
      try {
        parseEnv({ ...valid, DATABASE_URL: secret, STRIPE_SECRET_KEY: "sk_live_hunter2" });
      } catch (e) {
        return e as Error;
      }
    })();
    expect(error?.message).not.toContain("hunter2");
  });
});
