import {
  guestCookieOptions,
  hashGuestToken,
  newGuestToken,
  readCookie,
  signGuestToken,
  verifyGuestCookie,
} from "./guest-cookie.js";

const SECRET = "s".repeat(32);

describe("guest cart cookie", () => {
  it("makes long random tokens, never the same twice", () => {
    const a = newGuestToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newGuestToken()).not.toBe(a);
  });

  it("verifies its own signature and returns the token", () => {
    const token = newGuestToken();
    expect(verifyGuestCookie(signGuestToken(token, SECRET), SECRET)).toBe(token);
  });

  it("refuses an edited token, a forged signature, another secret and junk", () => {
    const token = newGuestToken();
    const cookie = signGuestToken(token, SECRET);
    const [, sig] = cookie.split(".");
    const otherToken = newGuestToken();
    for (const bad of [
      `${otherToken}.${sig}`, // someone else's token with this signature
      `${token}.${"A".repeat(43)}`,
      signGuestToken(token, "t".repeat(32)), // signed with another secret
      token, // no signature
      `${cookie}.extra`,
      "",
      undefined,
      "not a cookie",
      `${token}.${sig!.slice(1)}`, // wrong length
    ]) {
      expect(verifyGuestCookie(bad, SECRET), String(bad)).toBeNull();
    }
  });

  it("stores only a SHA-256 of the token", () => {
    const hash = hashGuestToken("abc");
    expect(hash).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(hash).toHaveLength(64); // fits carts.guest_token_hash CHAR(64)
  });

  it("reads one cookie from a Cookie header", () => {
    expect(readCookie("a=1; sw_cart=x.y; b=2", "sw_cart")).toBe("x.y");
    expect(readCookie("sw_cart=first; sw_cart=second", "sw_cart")).toBe("first");
    expect(readCookie("sw_cart_old=1", "sw_cart")).toBeUndefined();
    expect(readCookie(undefined, "sw_cart")).toBeUndefined();
    expect(readCookie("sw_cart=%41", "sw_cart")).toBe("A");
    expect(readCookie("sw_cart=%E0%A4%A", "sw_cart")).toBe("%E0%A4%A"); // bad escape: raw
  });

  it("is httpOnly, Lax, API-scoped, 30 days, Secure only in production", () => {
    expect(guestCookieOptions(false)).toEqual({
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/api/v1",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    expect(guestCookieOptions(true).secure).toBe(true);
  });
});
