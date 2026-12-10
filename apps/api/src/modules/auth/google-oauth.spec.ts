import type { AppConfig } from "../../config/config.module.js";
import { GoogleSignInError } from "./google-id-token.js";
import { GoogleOAuth } from "./google-oauth.js";

const CLIENT_ID = "123-abc.apps.googleusercontent.com";
const config = {
  env: {
    GOOGLE_CLIENT_ID: CLIENT_ID,
    GOOGLE_CLIENT_SECRET: "secret-value",
    GOOGLE_REDIRECT_URI: "http://localhost:4000/api/v1/auth/google/callback",
  },
} as unknown as AppConfig;

/** An unsigned ID token with these claims (the signature isn't read: see GoogleOAuth). */
const token = (claims: object) =>
  `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.sig`;
const valid = {
  iss: "https://accounts.google.com",
  aud: CLIENT_ID,
  exp: Math.floor(Date.now() / 1000) + 600,
  sub: "1234567890",
  email: "Reader@Example.com",
  email_verified: true,
  name: "Ada Reader",
};

describe("GoogleOAuth", () => {
  const google = new GoogleOAuth(config);

  it("sends the browser to Google with state, PKCE and only the basic scopes", () => {
    const attempt = google.newAttempt();
    const url = new URL(google.authorizationUrl(attempt));
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("client_id")).toBe(CLIENT_ID);
    expect(url.searchParams.get("state")).toBe(attempt.state);
    expect(url.searchParams.get("scope")).toBe("openid email profile");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("code_challenge")).not.toBe(attempt.verifier);
    expect(google.newAttempt().state).not.toBe(attempt.state);
  });

  it("reads the profile from a valid ID token", () => {
    expect(google.claims(token(valid))).toEqual({
      sub: "1234567890",
      email: "reader@example.com",
      emailVerified: true,
      name: "Ada Reader",
    });
  });

  it("refuses a token for another app, from another issuer, or expired", () => {
    for (const claims of [
      { ...valid, aud: "other.apps.googleusercontent.com" },
      { ...valid, iss: "https://evil.example" },
      { ...valid, exp: Math.floor(Date.now() / 1000) - 1 },
      { ...valid, sub: undefined },
    ]) {
      expect(() => google.claims(token(claims))).toThrow(GoogleSignInError);
    }
    expect(() => google.claims("not-a-token")).toThrow(GoogleSignInError);
  });

  it("treats a missing email_verified as unverified and names nameless readers by email", () => {
    const { email_verified: _v, name: _n, ...bare } = valid;
    expect(google.claims(token(bare))).toMatchObject({ emailVerified: false, name: "reader" });
  });
});
