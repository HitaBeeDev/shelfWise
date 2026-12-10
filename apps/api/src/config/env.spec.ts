import { problems, valid } from "./env.fixture.js";
import { parseEnv } from "./env.js";

describe("runtime environment", () => {
  it("accepts the local .env and fills defaults", () => {
    const env = parseEnv(valid);
    expect(env.NODE_ENV).toBe("development");
    expect(env.PORT).toBe(4000);
    expect(env.SMTP_PORT).toBe(1025);
    expect(env.STRIPE_SECRET_KEY).toBeUndefined();
    expect(env.WEB_ORIGIN).toEqual(["http://localhost:3000"]);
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
