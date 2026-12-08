import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { AccessTokens } from "../auth/access-tokens.js";

export interface AdminSocketUser {
  userId: string;
  /** The socket is disconnected then; the client reconnects with a fresh token. */
  expiresAt: number;
}

/**
 * Checks the role in the database on every (re)connect: the role inside a token can be up
 * to 15 minutes old, and sockets stay open.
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
