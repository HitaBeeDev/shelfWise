import { Injectable, UnauthorizedException } from "@nestjs/common";
import type { Me } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { toAuthUser, USER_SELECT } from "./auth-user.js";

@Injectable()
export class AuthProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async me(userId: string): Promise<Me> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...USER_SELECT,
        passwordHash: true,
        _count: { select: { accounts: true } },
      },
    });
    if (!user) throw new UnauthorizedException("Your session ended. Sign in again.");
    return {
      ...toAuthUser(user),
      googleLinked: user._count.accounts > 0,
      hasPassword: user.passwordHash !== null,
    };
  }
}
