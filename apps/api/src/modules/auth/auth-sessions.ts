import { Injectable, UnauthorizedException } from "@nestjs/common";
import type { AuthResponse } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { DemoVisitors } from "../demo/demo-visitors.service.js";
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
    private readonly demo: DemoVisitors,
  ) {}

  async refresh(refreshToken: string | undefined): Promise<SignedIn> {
    if (!refreshToken) throw new UnauthorizedException("Not signed in.");
    const rotated = await this.sessions.rotate(refreshToken);
    if (!rotated.ok) throw new UnauthorizedException("Your session ended. Sign in again.");
    const user = await this.prisma.user.findUnique({
      where: { id: rotated.userId },
      select: USER_SELECT,
    });
    // No demoExpiresAt: a session from before registration and personal sign-in were removed.
    if (!user?.demoExpiresAt || user.demoExpiresAt <= new Date()) {
      await this.sessions.revokeAll(rotated.userId);
      throw new UnauthorizedException("Your session ended. Sign in again.");
    }
    await this.demo.keepAlive(user.id);
    return { body: await this.authBody(user), refreshToken: rotated.refreshToken };
  }

  /** A demo visitor's data goes with their session: nobody can sign in to it again. */
  async logout(refreshToken: string | undefined): Promise<void> {
    const userId = refreshToken ? await this.sessions.revoke(refreshToken) : null;
    if (userId) await this.demo.end(userId);
  }

  async logoutAll(userId: string): Promise<void> {
    await this.sessions.revokeAll(userId);
  }

  async signIn(user: UserRow): Promise<SignedIn> {
    const { refreshToken } = await this.sessions.create(user.id);
    return { body: await this.authBody(user), refreshToken };
  }

  /** A private copy of the demo account, for the form and the one-click button alike. */
  async startDemo(): Promise<SignedIn> {
    const id = await this.demo.start();
    return this.signIn(
      await this.prisma.user.findUniqueOrThrow({ where: { id }, select: USER_SELECT }),
    );
  }

  private async authBody(user: UserRow): Promise<AuthResponse> {
    const accessToken = await this.tokens.sign({
      userId: user.id,
      role: user.role,
      demo: user.demoExpiresAt !== null,
    });
    return { accessToken, user: toAuthUser(user) };
  }
}
