import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { isDemoAddress } from "../demo/demo-address.js";
import { AuthSessions, type SignedIn } from "./auth-sessions.js";
import { USER_SELECT } from "./auth-user.js";
import type { GoogleProfile } from "./google-id-token.js";

/**
 * "link": linking to a password account with an unconfirmed address could hand an unproven
 * account to whoever made it.
 */
export class GoogleAccountError extends Error {
  constructor(readonly reason: "unverified" | "link") {
    super(`Google sign-in refused: ${reason}`);
  }
}

@Injectable()
export class GoogleAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: AuthSessions,
  ) {}

  /**
   * Matches by Google's user id first, so a changed Gmail address still finds the account.
   * Otherwise only a verified address on both sides links accounts.
   */
  async googleSignIn(profile: GoogleProfile): Promise<SignedIn> {
    const linked = await this.prisma.account.findUnique({
      where: {
        provider_providerAccountId: { provider: "GOOGLE", providerAccountId: profile.sub },
      },
      select: { user: { select: USER_SELECT } },
    });
    if (linked) return this.sessions.signIn(linked.user);
    if (!profile.emailVerified || isDemoAddress(profile.email))
      throw new GoogleAccountError("unverified");

    const existing = await this.prisma.user.findUnique({
      where: { email: profile.email },
      select: USER_SELECT,
    });
    if (existing) {
      if (existing.emailVerifiedAt === null) throw new GoogleAccountError("link");
      await this.prisma.account.create({
        data: { userId: existing.id, provider: "GOOGLE", providerAccountId: profile.sub },
        select: { id: true },
      });
      return this.sessions.signIn(existing);
    }

    const user = await this.prisma.user.create({
      data: {
        email: profile.email,
        name: profile.name,
        emailVerifiedAt: new Date(),
        accounts: { create: { provider: "GOOGLE", providerAccountId: profile.sub } },
      },
      select: USER_SELECT,
    });
    return this.sessions.signIn(user);
  }
}
