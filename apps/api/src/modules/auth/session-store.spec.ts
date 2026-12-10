import { hashSecret, parseRefreshToken } from "./refresh-token.js";

const ID = "0196f4a2-7c1e-7d3a-9b2f-3c4d5e6f7a8b";
const SECRET = "a".repeat(43);

describe("parseRefreshToken", () => {
  it("splits a well-formed token", () => {
    expect(parseRefreshToken(`${ID}.${SECRET}`)).toEqual({ sessionId: ID, secret: SECRET });
  });

  it.each([
    ["empty", ""],
    ["no secret", ID],
    ["empty secret", `${ID}.`],
    ["short secret", `${ID}.${"a".repeat(42)}`],
    ["secret not base64url", `${ID}.${"a".repeat(42)}+`],
    ["session id not a uuid", `session.${SECRET}`],
    ["a Redis key pattern in the id", `*.${SECRET}`],
    ["extra part", `${ID}.${SECRET}.x`],
  ])("refuses %s", (_, token) => {
    expect(parseRefreshToken(token)).toBeNull();
  });
});

describe("hashSecret", () => {
  it("is SHA-256 hex and never the secret itself", () => {
    expect(hashSecret(SECRET)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashSecret(SECRET)).not.toContain(SECRET);
  });
});
