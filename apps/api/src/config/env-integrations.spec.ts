import { mail, problems, valid } from "./env.fixture.js";
import { parseEnv } from "./env.js";

describe("integration environment", () => {
  it("refuses a live Stripe key: test mode only", () => {
    expect(problems({ ...valid, STRIPE_SECRET_KEY: "sk_test_51abc" })).toEqual([]);
    expect(problems({ ...valid, STRIPE_SECRET_KEY: "sk_live_51abc" })).toEqual([
      "STRIPE_SECRET_KEY must be a test-mode key (sk_test_…), never a live one",
    ]);
    expect(problems({ ...valid, STRIPE_WEBHOOK_SECRET: "secret" })).toHaveLength(1);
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
    // With email off (the Vercel demo) none of them is needed.
    expect(problems({ ...production, EMAIL_OFF: "true" })).toEqual([]);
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
    expect(parseEnv(valid).BULL_BOARD_USER).toBeUndefined();
  });

  it("checks the shape of CLOUDINARY_URL", () => {
    expect(problems({ ...valid, CLOUDINARY_URL: "cloudinary://123:abc@my-cloud" })).toEqual([]);
    expect(problems({ ...valid, CLOUDINARY_URL: "https://api.cloudinary.com" })).toEqual([
      "CLOUDINARY_URL must look like cloudinary://<api_key>:<api_secret>@<cloud_name>",
    ]);
  });
});
