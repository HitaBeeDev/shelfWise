import { randomUUID } from "node:crypto";

import { SignJWT, UnsecuredJWT } from "jose";

import { AppConfig } from "../../config/config.module.js";
import type { Env } from "../../config/env.js";
import { AccessTokens } from "./access-tokens.js";

const SECRET = "a-test-secret-that-is-at-least-32-chars";
const tokensWith = (secret: string) =>
  new AccessTokens(new AppConfig({ JWT_ACCESS_SECRET: secret } as Env));

describe("AccessTokens", () => {
  const tokens = tokensWith(SECRET);
  const userId = randomUUID();

  it("signs a 15-minute token and verifies it back", async () => {
    const before = Date.now();
    const claims = await tokens.verify(await tokens.sign({ userId, role: "ADMIN" }));
    expect(claims).toMatchObject({ userId, role: "ADMIN" });
    expect(claims!.expiresAt).toBeGreaterThanOrEqual(before + 14 * 60_000);
    expect(claims!.expiresAt).toBeLessThanOrEqual(Date.now() + 15 * 60_000 + 1_000);
  });

  it("★ refuses a token signed with another secret, or edited", async () => {
    const other = await tokensWith(`${SECRET}-other`).sign({ userId, role: "ADMIN" });
    expect(await tokens.verify(other)).toBeNull();

    const customer = await tokens.sign({ userId, role: "CUSTOMER" });
    const [header, , signature] = customer.split(".");
    const promoted = Buffer.from(JSON.stringify({ sub: userId, role: "ADMIN" })).toString(
      "base64url",
    );
    expect(await tokens.verify(`${header}.${promoted}.${signature}`)).toBeNull();
  });

  it("★ refuses alg none and other algorithms", async () => {
    const unsigned = new UnsecuredJWT({ role: "ADMIN" })
      .setSubject(userId)
      .setIssuer("shelfwise-api")
      .setAudience("shelfwise")
      .setExpirationTime("15m")
      .encode();
    expect(await tokens.verify(unsigned)).toBeNull();

    const hs512 = await new SignJWT({ role: "ADMIN" })
      .setProtectedHeader({ alg: "HS512" })
      .setSubject(userId)
      .setIssuer("shelfwise-api")
      .setAudience("shelfwise")
      .setExpirationTime("15m")
      .sign(new TextEncoder().encode(SECRET));
    expect(await tokens.verify(hs512)).toBeNull();
  });

  it("refuses an expired token, another issuer or audience, and an unknown role", async () => {
    expect(await tokens.verify(await tokens.sign({ userId, role: "ADMIN" }, -1))).toBeNull();
    const key = new TextEncoder().encode(SECRET);
    const build = (claims: Record<string, unknown>, iss: string, aud: string) =>
      new SignJWT(claims)
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(userId)
        .setIssuer(iss)
        .setAudience(aud)
        .setExpirationTime("15m")
        .sign(key);
    expect(await tokens.verify(await build({ role: "ADMIN" }, "someone", "shelfwise"))).toBeNull();
    expect(await tokens.verify(await build({ role: "ADMIN" }, "shelfwise-api", "x"))).toBeNull();
    expect(
      await tokens.verify(await build({ role: "ROOT" }, "shelfwise-api", "shelfwise")),
    ).toBeNull();
    expect(
      await tokens.verify(await build({ role: "ADMIN" }, "shelfwise-api", "shelfwise")),
    ).not.toBeNull();
  });

  it("never throws on garbage", async () => {
    for (const token of [undefined, null, 42, "", "a.b.c", "x".repeat(10_000), {}]) {
      expect(await tokens.verify(token)).toBeNull();
    }
  });
});
