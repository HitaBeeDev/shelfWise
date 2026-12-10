import { mail, problems, valid } from "./env.fixture.js";
import { parseEnv } from "./env.js";

describe("web origins and proxy trust", () => {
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
});
