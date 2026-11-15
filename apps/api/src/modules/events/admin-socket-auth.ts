import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { AccessTokens } from "../auth/access-tokens.js";

export interface AdminSocketUser {
  userId: string;
  /** The socket is disconnected then (ms since epoch); the client reconnects with a fresh token. */
  expiresAt: number;
}

/**
 * ★ Who may join the `/admin` live feed (CHECKLIST 17): called on every (re)connect with
 * the handshake's `auth.token` (the web client sends its current access token each time).
 *
 * 1. A valid access token (AccessTokens.verify: signature, HS256 only, expiry, issuer,
 *    audience).
 * 2. The user still exists and is an ADMIN **in the database**: the role inside a token
 *    can be up to 15 minutes old (a demoted admin, a deleted account).
 *
 * Anything else → null, and the gateway refuses the connection.
 */
@Injectable()
export class AdminSocketAuth {
  constructor(
    private readonly tokens: AccessTokens,
    private readonly prisma: PrismaService,
  ) {}

  async authenticate(token: unknown): Promise<AdminSocketUser | null> {
    const claims = await this.tokens.verify(token);
    if (claims?.role !== "ADMIN") return null;
    const user = await this.prisma.user.findUnique({
      where: { id: claims.userId },
      select: { role: true },
    });
    if (user?.role !== "ADMIN") return null;
    return { userId: claims.userId, expiresAt: claims.expiresAt };
  }
}
