import type { Prisma } from "../generated/prisma/client.js";
import type { PrismaService } from "./prisma.service.js";

/**
 * Runs `work` with the user's row locked, so two tabs changing the same account's list
 * (addresses, payment methods) queue up instead of breaking its limits.
 */
export function withUserLocked<T>(
  prisma: PrismaService,
  userId: string,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
    return work(tx);
  });
}
