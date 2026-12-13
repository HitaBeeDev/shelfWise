import { DEMO_ACCOUNTS, DEMO_SESSION_TTL_HOURS } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";
import { newDemoAddress } from "./demo-address.js";

type Tx = Prisma.TransactionClient;

export const demoExpiry = (now: Date) =>
  new Date(now.getTime() + DEMO_SESSION_TTL_HOURS * 3_600_000);

/** An ordinary customer without a password, so only a demo sign-in can open it. */
export function createVisitor(tx: Tx, now: Date, id?: string) {
  return tx.user.create({
    data: {
      ...(id && { id }),
      email: newDemoAddress(),
      name: DEMO_ACCOUNTS.guest.name,
      role: "CUSTOMER",
      emailVerifiedAt: now,
      demoExpiresAt: demoExpiry(now),
      rememberViews: true,
      personalizedAt: now,
    },
    select: { id: true },
  });
}

/**
 * The caller must hold the visitor's row lock. Orders, support requests and gift cards
 * would outlive the user row, so they go first; the rest cascades. A card from someone
 * else's purchase, or now in someone else's wallet, is left alone.
 */
export async function deleteVisitor(tx: Tx, userId: string): Promise<void> {
  await tx.supportRequest.deleteMany({ where: { userId } });
  await tx.order.deleteMany({ where: { userId } });
  await tx.giftCard.deleteMany({
    where: {
      purchaserUserId: userId,
      OR: [{ walletUserId: null }, { walletUserId: userId }],
    },
  });
  await tx.user.deleteMany({ where: { id: userId, demoExpiresAt: { not: null } } });
}

/** Locks the row; false for a registered user, or a visitor already gone. */
export async function lockVisitor(tx: Tx, userId: string): Promise<boolean> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id::text FROM users
    WHERE id = ${userId}::uuid AND demo_expires_at IS NOT NULL FOR UPDATE`;
  return rows.length === 1;
}
