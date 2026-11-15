import { Injectable } from "@nestjs/common";
import { ACCESS_TOKEN_TTL_MINUTES, type Role, roleSchema } from "@shelfwise/shared";
import { jwtVerify, SignJWT } from "jose";

import { AppConfig } from "../../config/config.module.js";

const ALGORITHM = "HS256";
const ISSUER = "shelfwise-api";
const AUDIENCE = "shelfwise";

export interface AccessTokenClaims {
  userId: string;
  role: Role;
  /** When the token stops working (ms since epoch). */
  expiresAt: number;
}

/**
 * ★ Access tokens (CHECKLIST 10.1 / 17): JWT, HS256 with JWT_ACCESS_SECRET, 15 minutes,
 * `sub` = user id, `role`, fixed issuer and audience. The client keeps it in memory and
 * sends it as `Authorization: Bearer` (REST) or Socket.IO `auth.token` (live feed).
 *
 * `verify` accepts only HS256 (no `alg: none`, no key confusion), checks signature,
 * expiry, issuer and audience, and never throws: anything wrong is `null`. The role in a
 * token can be up to 15 minutes old, so admin checks also read it from the database.
 *
 * Phase 10's login, refresh and Google callback sign with `sign`; the live feed's
 * handshake verifies with `verify`.
 */
@Injectable()
export class AccessTokens {
  private readonly key: Uint8Array;

  constructor(config: AppConfig) {
    this.key = new TextEncoder().encode(config.env.JWT_ACCESS_SECRET);
  }

  /** `ttlSeconds` is for tests; real tokens always get ACCESS_TOKEN_TTL_MINUTES. */
  sign(
    user: { userId: string; role: Role },
    ttlSeconds = ACCESS_TOKEN_TTL_MINUTES * 60,
  ): Promise<string> {
    return new SignJWT({ role: user.role })
      .setProtectedHeader({ alg: ALGORITHM, typ: "JWT" })
      .setSubject(user.userId)
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(Math.floor(Date.now() / 1_000) + ttlSeconds)
      .sign(this.key);
  }

  async verify(token: unknown): Promise<AccessTokenClaims | null> {
    if (typeof token !== "string" || token.length === 0 || token.length > 4_096) return null;
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: [ALGORITHM],
        issuer: ISSUER,
        audience: AUDIENCE,
        requiredClaims: ["sub", "exp"],
      });
      const role = roleSchema.safeParse(payload.role);
      if (!payload.sub || !role.success || payload.exp === undefined) return null;
      return { userId: payload.sub, role: role.data, expiresAt: payload.exp * 1_000 };
    } catch {
      return null;
    }
  }
}
