import { createHash, randomBytes } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { z } from "zod";

import { AppConfig } from "../../config/config.module.js";

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const TIMEOUT_MS = 8_000;

export interface GoogleProfile {
  /** Accounts are linked by this, never the email. */
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

/** Never shown verbatim. */
export class GoogleSignInError extends Error {}

export interface GoogleAttempt {
  state: string;
  verifier: string;
}

const tokenResponse = z.object({ id_token: z.string().min(1) });
const idTokenClaims = z.object({
  iss: z.string(),
  aud: z.string(),
  exp: z.number(),
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.boolean().optional(),
  name: z.string().optional(),
});

const base64url = (bytes: Buffer) => bytes.toString("base64url");

/**
 * Authorization code flow with PKCE. The ID token comes straight from Google's token
 * endpoint over TLS, so per OpenID Connect Core 3.1.3.7 its signature isn't checked again;
 * audience, issuer and expiry are.
 */
@Injectable()
export class GoogleOAuth {
  constructor(private readonly config: AppConfig) {}

  get enabled(): boolean {
    return this.config.env.GOOGLE_CLIENT_ID !== undefined;
  }

  newAttempt(): GoogleAttempt {
    return { state: base64url(randomBytes(24)), verifier: base64url(randomBytes(48)) };
  }

  authorizationUrl(attempt: GoogleAttempt): string {
    const url = new URL(AUTHORIZE_URL);
    url.search = new URLSearchParams({
      client_id: this.config.env.GOOGLE_CLIENT_ID!,
      redirect_uri: this.config.env.GOOGLE_REDIRECT_URI,
      response_type: "code",
      scope: "openid email profile",
      state: attempt.state,
      code_challenge: base64url(createHash("sha256").update(attempt.verifier).digest()),
      code_challenge_method: "S256",
      prompt: "select_account",
    }).toString();
    return url.toString();
  }

  async profile(code: string, verifier: string): Promise<GoogleProfile> {
    const { env } = this.config;
    let res: Response;
    try {
      res = await fetch(TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID!,
          client_secret: env.GOOGLE_CLIENT_SECRET!,
          redirect_uri: env.GOOGLE_REDIRECT_URI,
          grant_type: "authorization_code",
          code_verifier: verifier,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      throw new GoogleSignInError(`token request failed: ${String(error)}`);
    }
    if (!res.ok) throw new GoogleSignInError(`token endpoint answered ${res.status}`);
    const body = tokenResponse.safeParse(await res.json().catch(() => null));
    if (!body.success) throw new GoogleSignInError("no ID token in the answer");
    return this.claims(body.data.id_token);
  }

  claims(idToken: string): GoogleProfile {
    const payload = idToken.split(".")[1];
    let raw: unknown;
    try {
      raw = JSON.parse(Buffer.from(payload ?? "", "base64url").toString("utf8"));
    } catch {
      throw new GoogleSignInError("unreadable ID token");
    }
    const parsed = idTokenClaims.safeParse(raw);
    if (!parsed.success) throw new GoogleSignInError("ID token without the expected claims");
    const c = parsed.data;
    if (c.aud !== this.config.env.GOOGLE_CLIENT_ID) throw new GoogleSignInError("wrong audience");
    if (!ISSUERS.includes(c.iss)) throw new GoogleSignInError("wrong issuer");
    if (c.exp * 1000 <= Date.now()) throw new GoogleSignInError("expired ID token");
    const email = c.email.trim().toLowerCase();
    return {
      sub: c.sub,
      email,
      emailVerified: c.email_verified === true,
      name: c.name?.trim().slice(0, 100) || email.split("@")[0]!,
    };
  }
}
