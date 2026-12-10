import { Injectable, UnauthorizedException } from "@nestjs/common";
import type { AuthResponse } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { AccessTokens } from "./access-tokens.js";
import { toAuthUser, USER_SELECT, type UserRow } from "./auth-user.js";
import { SessionStore } from "./session-store.js";

export interface SignedIn {
  body: AuthResponse;
  refreshToken: string;
}

@Injectable()
export class AuthSessions {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionStore,
    private readonly tokens: AccessTokens,
  ) {}

  async refresh(refreshToken: string | undefined): Promise<SignedIn> {
    if (!refreshToken) throw new UnauthorizedException("Not signed in.");
    const rotated = await this.sessions.rotate(refreshToken);
    if (!rotated.ok) throw new UnauthorizedException("Your session ended. Sign in again.");
    const user = await this.prisma.user.findUnique({
      where: { id: rotated.userId },
      select: USER_SELECT,
    });
    if (!user) {
      await this.sessions.revokeAll(rotated.userId);
      throw new UnauthorizedException("Your session ended. Sign in again.");
    }
    return {
      body: {
        accessToken: await this.tokens.sign({ userId: user.id, role: user.role }),
        user: toAuthUser(user),
      },
      refreshToken: rotated.refreshToken,
    };
  }

  logout(refreshToken: string | undefined): Promise<void> {
    return refreshToken ? this.sessions.revoke(refreshToken) : Promise.resolve();
  }

  async logoutAll(userId: string): Promise<void> {
    await this.sessions.revokeAll(userId);
  }

  async signIn(user: UserRow): Promise<SignedIn> {
    const { refreshToken } = await this.sessions.create(user.id);
    const accessToken = await this.tokens.sign({ userId: user.id, role: user.role });
    return { body: { accessToken, user: toAuthUser(user) }, refreshToken };
  }
}
