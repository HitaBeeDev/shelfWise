import { ConflictException, Injectable } from "@nestjs/common";

import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { SessionStore } from "../auth/session-store.js";

export const LAST_ADMIN = "You are the only admin. Make someone else an admin first.";

/** Only the country remains, for VAT. */
const anonymousAddress = (country: unknown) => ({
  fullName: "Deleted customer",
  line1: "Removed",
  postalCode: "0",
  city: "Removed",
  country: country === "AT" || country === "CH" ? country : "DE",
});

/** Closing an account for good. */
@Injectable()
export class AccountDeletionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionStore,
  ) {}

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
