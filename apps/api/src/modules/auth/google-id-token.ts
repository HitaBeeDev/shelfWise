import { z } from "zod";

const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
export interface GoogleProfile {
  /** Accounts are linked by this, never the email. */
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

/** Never shown verbatim. */
export class GoogleSignInError extends Error {}

const idTokenClaims = z.object({
  iss: z.string(),
  aud: z.string(),
  exp: z.number(),
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.boolean().optional(),
  name: z.string().optional(),
});

export function googleIdTokenClaims(idToken: string, clientId: string | undefined): GoogleProfile {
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
  if (c.aud !== clientId) throw new GoogleSignInError("wrong audience");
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
