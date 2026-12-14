import { Injectable, UnauthorizedException } from "@nestjs/common";
import { verify } from "@node-rs/argon2";
import { DEMO_ACCOUNTS, type LoginInput } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { AuthSessions, type SignedIn } from "./auth-sessions.js";

export const WRONG_CREDENTIALS = "Wrong email or password.";

/**
 * Only the published demo account can sign in, and nobody can register, so the shop keeps
 * no visitor accounts. Other rows in `users` (seeded customers, the admin) are refused.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: AuthSessions,
  ) {}

  async login({ email, password }: LoginInput): Promise<SignedIn> {
    if (email !== DEMO_ACCOUNTS.guest.email) throw new UnauthorizedException(WRONG_CREDENTIALS);
    const template = await this.prisma.user.findUnique({
      where: { email },
      select: { passwordHash: true },
    });
    if (!template?.passwordHash || !(await verify(template.passwordHash, password))) {
      throw new UnauthorizedException(WRONG_CREDENTIALS);
    }
    return this.sessions.startDemo();
  }
}
