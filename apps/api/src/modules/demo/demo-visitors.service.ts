import { ConflictException, ForbiddenException, Injectable, Logger } from "@nestjs/common";
import { DEMO_ACCOUNTS } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { DemoCard } from "./data/demo-card.js";
import { fillDemoAccount } from "./data/fill-demo-account.js";
import { createVisitor, deleteVisitor, demoExpiry, lockVisitor } from "./demo-visitor-row.js";

export const MAX_DEMO_VISITORS = 500;
export const DEMO_UNAVAILABLE = "The demo isn't available right now. Please try again later.";
const PURGE_BATCH = 200;
const TX = { maxWait: 10_000, timeout: 30_000 };

/**
 * Each demo sign-in gets its own user row with its own copy of the demo data, so the
 * ordinary `userId` checks keep visitors apart. The published account is only the
 * template: without its password (see setDemoPasswords) the demo is off.
 */
@Injectable()
export class DemoVisitors {
  private readonly log = new Logger("Demo");

  constructor(
    private readonly prisma: PrismaService,
    private readonly card: DemoCard,
  ) {}

  async start(now = new Date()): Promise<string> {
    const [template, visitors] = await Promise.all([
      this.prisma.user.count({
        where: { email: DEMO_ACCOUNTS.guest.email, passwordHash: { not: null } },
      }),
      this.prisma.user.count({ where: { demoExpiresAt: { gt: now } } }),
    ]);
    if (template === 0 || visitors >= MAX_DEMO_VISITORS) {
      // Not a 503: the error filter hides the message of every 5xx.
      throw new ConflictException(DEMO_UNAVAILABLE);
    }
    const { id } = await this.prisma.$transaction(async (tx) => {
      const visitor = await createVisitor(tx, now);
      await fillDemoAccount(tx, visitor.id, now);
      return visitor;
    }, TX);
    await this.card.save(id, now);
    return id;
  }

  /** Keeps the id, so the visitor's session and other tabs stay signed in. */
  async reset(userId: string, now = new Date()): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      if (!(await lockVisitor(tx, userId))) {
        throw new ForbiddenException("Only a demo account can be reset.");
      }
      await deleteVisitor(tx, userId);
      await createVisitor(tx, now, userId);
      await fillDemoAccount(tx, userId, now);
    }, TX);
    await this.card.save(userId, now);
  }

  /** Called on every token refresh, so an active visitor never expires. */
  async keepAlive(userId: string, now = new Date()): Promise<void> {
    await this.prisma.user.updateMany({
      where: { id: userId, demoExpiresAt: { not: null } },
      data: { demoExpiresAt: demoExpiry(now) },
    });
  }

  /** Does nothing for a registered user. */
  async end(userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      if (await lockVisitor(tx, userId)) await deleteVisitor(tx, userId);
    }, TX);
  }

  async purgeExpired(now = new Date()): Promise<number> {
    const expired = await this.prisma.user.findMany({
      where: { demoExpiresAt: { lte: now } },
      select: { id: true },
      take: PURGE_BATCH,
    });
    for (const { id } of expired) await this.end(id);
    if (expired.length > 0) this.log.log(`Deleted ${expired.length} expired demo accounts`);
    return expired.length;
  }
}
