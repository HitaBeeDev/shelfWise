import { randomBytes } from "node:crypto";

import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import {
  type SavableMethod,
  SAVED_PAYMENT_METHODS_MAX,
  savedMethodLabel,
  type SavedPaymentMethod,
  type SavedPaymentMethods,
} from "@shelfwise/shared";

import { Signer } from "../../common/signing.js";
import { isUuid } from "../../common/uuid.js";
import { AppConfig } from "../../config/config.module.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";

const NOT_FOUND = "No saved payment method with that id.";

const select = {
  id: true,
  type: true,
  brand: true,
  last4: true,
  expMonth: true,
  expYear: true,
  holder: true,
  createdAt: true,
} satisfies Prisma.SavedPaymentMethodSelect;
type Row = Prisma.SavedPaymentMethodGetPayload<{ select: typeof select }>;

const toMethod = (row: Row): SavedPaymentMethod => {
  const type = row.type as SavedPaymentMethod["type"];
  return {
    id: row.id,
    type,
    brand: row.brand,
    last4: row.last4,
    expMonth: row.expMonth,
    expYear: row.expYear,
    holder: row.holder,
    label: savedMethodLabel({ type, brand: row.brand, last4: row.last4 }),
    createdAt: row.createdAt.toISOString(),
  };
};

/**
 * The demo provider's equivalent of saved Stripe PaymentMethods. Stores only what a PSP
 * shows back (brand, last 4, expiry, holder), never the number or CVC. A keyed HMAC of the
 * number spots duplicates without being reversible. Anyone else's id is a 404.
 */
@Injectable()
export class SavedMethodsService {
  private readonly log = new Logger("SavedPaymentMethods");
  private readonly fingerprints: Signer;

  constructor(
    private readonly prisma: PrismaService,
    config: AppConfig,
  ) {
    this.fingerprints = new Signer(config.env.COOKIE_SECRET, "payment-method-fingerprint");
  }

  async list(userId: string): Promise<SavedPaymentMethods> {
    const rows = await this.prisma.savedPaymentMethod.findMany({
      where: { userId },
      select,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return { methods: rows.map(toMethod) };
  }

  async get(userId: string, id: string): Promise<SavedPaymentMethod> {
    const row = isUuid(id)
      ? await this.prisma.savedPaymentMethod.findFirst({ where: { id, userId }, select })
      : null;
    if (!row) throw new NotFoundException(NOT_FOUND);
    return toMethod(row);
  }

  /** Locks the user row so two tabs can't exceed the limit; a sixth replaces the oldest. */
  async save(userId: string, method: SavableMethod): Promise<SavedPaymentMethod> {
    const fingerprint = this.fingerprints.sign(`${method.type}:${method.secretForFingerprint}`);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
      const existing = await tx.savedPaymentMethod.findUnique({
        where: { userId_fingerprint: { userId, fingerprint } },
        select,
      });
      if (existing) return toMethod(existing);
      const all = await tx.savedPaymentMethod.findMany({
        where: { userId },
        select: { id: true },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });
      const over = all.length - SAVED_PAYMENT_METHODS_MAX + 1;
      if (over > 0) {
        await tx.savedPaymentMethod.deleteMany({
          where: { id: { in: all.slice(0, over).map((m) => m.id) } },
        });
        this.log.log(`User ${userId}: oldest saved payment method replaced`);
      }
      const row = await tx.savedPaymentMethod.create({
        data: {
          userId,
          type: method.type,
          brand: method.brand,
          last4: method.last4,
          expMonth: method.expMonth,
          expYear: method.expYear,
          holder: method.holder,
          providerRef: `pm_demo_${randomBytes(12).toString("hex")}`,
          fingerprint,
        },
        select,
      });
      return toMethod(row);
    });
  }

  /** Idempotent; someone else's id changes nothing. */
  async remove(userId: string, id: string): Promise<void> {
    if (!isUuid(id)) return;
    await this.prisma.savedPaymentMethod.deleteMany({ where: { id, userId } });
  }
}
