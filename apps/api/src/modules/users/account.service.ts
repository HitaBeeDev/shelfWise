import { Injectable } from "@nestjs/common";
import { hash, verify } from "@node-rs/argon2";
import type { ChangePasswordInput, Me, UpdateProfileInput } from "@shelfwise/shared";

import { fieldError } from "../../common/field-error.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuthProfileService } from "../auth/auth-profile.service.js";
import { SessionStore } from "../auth/session-store.js";

export const WRONG_CURRENT_PASSWORD = "Current password is wrong.";
export const CURRENT_PASSWORD_NEEDED = "Enter your current password.";

/** A reader changing their own name or password. */
@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profile: AuthProfileService,
    private readonly sessions: SessionStore,
  ) {}

  async updateProfile(userId: string, { name }: UpdateProfileInput): Promise<Me> {
    await this.prisma.user.update({ where: { id: userId }, data: { name }, select: { id: true } });
    return this.profile.me(userId);
  }

  /**
   * Signs out every session, so a stolen session dies with the old password. A Google-only
   * account sets its first password without the current one.
   */
  async changePassword(
    userId: string,
    input: ChangePasswordInput,
  ): Promise<{ refreshToken: string }> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (user.passwordHash !== null) {
      if (!input.currentPassword) throw fieldError(400, "currentPassword", CURRENT_PASSWORD_NEEDED);
      if (!(await verify(user.passwordHash, input.currentPassword))) {
        throw fieldError(400, "currentPassword", WRONG_CURRENT_PASSWORD);
      }
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hash(input.newPassword) },
      select: { id: true },
    });
    await this.sessions.revokeAll(userId);
    return { refreshToken: (await this.sessions.create(userId)).refreshToken };
  }
}
