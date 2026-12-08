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

/** What a deleted customer's orders keep of the address: the country (VAT), nothing else. */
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

/**
 * The signed-in user's own account (Settings): name, password, deleting the account.
 * Contract routes account.updateProfile, account.changePassword, account.delete.
 */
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
   * Checks the current password (a Google-only account sets its first one without), then
   * signs out every session: a stolen session dies with the old password. The caller gets
   * a fresh session back for this browser.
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
   * ★ Deletes the account (GDPR Art. 17). Orders stay (tax law keeps invoices for years)
   * but lose the link to the person: email, name and address go, the country stays for
   * VAT, and gift card messages are cleared. Everything personal hangs off the user with
   * ON DELETE CASCADE (cart, reviews, Google link, tokens, back-in-stock and special
   * order requests, interests). One transaction; then every session ends.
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
            // customer's too (CHECKLIST 25.7).
            deliveryPoint: Prisma.DbNull,
            deliveryNote: null,
            items: { updateMany: { where: {}, data: { giftMessage: null } } },
          },
          select: { id: true },
        });
      }
      // user_id → NULL on the orders (SetNull), the rest cascades.
      await tx.user.delete({ where: { id: userId }, select: { id: true } });
    });
    await this.sessions.revokeAll(userId);
  }
}
