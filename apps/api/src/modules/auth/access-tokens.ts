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
  demo: boolean;
  /** Ms since epoch. */
  expiresAt: number;
}

/**
 * HS256 JWTs kept in browser memory. `verify` accepts only HS256 (no `alg: none`, no key
 * confusion) and returns null rather than throwing. A token's role can be up to 15 minutes
 * old, so long-lived connections check the database instead.
 */
@Injectable()
export class AccessTokens {
  private readonly key: Uint8Array;

  constructor(config: AppConfig) {
    this.key = new TextEncoder().encode(config.env.JWT_ACCESS_SECRET);
  }

  /** `ttlSeconds` is for tests only. */
  sign(
    user: { userId: string; role: Role; demo?: boolean },
    ttlSeconds = ACCESS_TOKEN_TTL_MINUTES * 60,
  ): Promise<string> {
    return new SignJWT({ role: user.role, ...(user.demo && { demo: true }) })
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
      return {
        userId: payload.sub,
        role: role.data,
        demo: payload.demo === true,
        expiresAt: payload.exp * 1_000,
      };
    } catch {
      return null;
    }
  }
}
