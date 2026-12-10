import { mail, problems, valid } from "./env.fixture.js";
import { parseEnv } from "./env.js";

describe("authentication and internal secrets", () => {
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
});
