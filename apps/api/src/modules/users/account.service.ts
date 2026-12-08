import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { hash, verify } from "@node-rs/argon2";
import type { ChangePasswordInput, Me, UpdateProfileInput } from "@shelfwise/shared";

import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuthService } from "../auth/auth.service.js";
import { SessionStore } from "../auth/session-store.js";

export const WRONG_CURRENT_PASSWORD = "Current password is wrong.";
export const CURRENT_PASSWORD_NEEDED = "Enter your current password.";
export const LAST_ADMIN = "You are the only admin. Make someone else an admin first.";

/** Only the country remains, for VAT. */
const anonymousAddress = (country: unknown) => ({
  fullName: "Deleted customer",
  line1: "Removed",
  postalCode: "0",
  city: "Removed",
  country: country === "AT" || country === "CH" ? country : "DE",
});

function fieldError(field: string, message: string): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    error: "Bad Request",
    message,
    details: { fieldErrors: { [field]: [message] } },
  });
}

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly sessions: SessionStore,
  ) {}

  async updateProfile(userId: string, { name }: UpdateProfileInput): Promise<Me> {
    await this.prisma.user.update({ where: { id: userId }, data: { name }, select: { id: true } });
    return this.auth.me(userId);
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
      if (!input.currentPassword) throw fieldError("currentPassword", CURRENT_PASSWORD_NEEDED);
      if (!(await verify(user.passwordHash, input.currentPassword))) {
        throw fieldError("currentPassword", WRONG_CURRENT_PASSWORD);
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

  /**
   * GDPR Art. 17. Orders stay (tax law keeps invoices) but are anonymised; everything else
   * personal cascades from the user row.
   */
  async delete(userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { role: true },
      });
      if (user.role === "ADMIN" && (await tx.user.count({ where: { role: "ADMIN" } })) === 1) {
        throw new ConflictException(LAST_ADMIN);
      }
      const orders = await tx.order.findMany({
        where: { userId },
        select: { id: true, shippingAddress: true, billingAddress: true },
      });
      for (const order of orders) {
        const country = (order.shippingAddress as { country?: unknown } | null)?.country;
        const billingCountry = (order.billingAddress as { country?: unknown } | null)?.country;
        await tx.order.update({
          where: { id: order.id },
          data: {
            email: `deleted-${order.id}@deleted.invalid`,
            shippingAddress: anonymousAddress(country),
            ...(order.billingAddress !== null && {
              billingAddress: anonymousAddress(billingCountry),
            }),
            // The pickup point (older orders carry a Postnummer in it) and the note are the
            // customer's too.
            deliveryPoint: Prisma.DbNull,
            deliveryNote: null,
            items: { updateMany: { where: {}, data: { giftMessage: null } } },
          },
          select: { id: true },
        });
      }
      // Orders' user_id becomes NULL; the rest cascades.
      await tx.user.delete({ where: { id: userId }, select: { id: true } });
    });
    await this.sessions.revokeAll(userId);
  }
}
