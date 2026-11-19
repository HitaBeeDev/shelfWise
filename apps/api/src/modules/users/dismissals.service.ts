import { Injectable, NotFoundException } from "@nestjs/common";
import type { Dismissals } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_BOOK = "No book with that id.";

/**
 * ★ "Not interested" on a personal suggestion (CHECKLIST 25.2). Stored per **work**, so
 * marking one edition hides every edition. PersonalShelvesService leaves these works off
 * every recommendation shelf and counts them as a mild dislike for "Picked for you".
 */
@Injectable()
export class DismissalsService {
  constructor(private readonly prisma: PrismaService) {}

  async count(userId: string): Promise<Dismissals> {
    return { count: await this.prisma.dismissedWork.count({ where: { userId } }) };
  }

  /** Idempotent: marking the same book (or another edition of it) again changes nothing. */
  async dismiss(userId: string, productId: string): Promise<void> {
    const workId = await this.workOf(productId);
    await this.prisma.dismissedWork.upsert({
      where: { userId_workId: { userId, workId } },
      create: { userId, workId },
      update: {},
      select: { workId: true },
    });
  }

  /** Idempotent: undoing a book that isn't hidden is fine. */
  async undismiss(userId: string, productId: string): Promise<void> {
    const workId = await this.workOf(productId);
    await this.prisma.dismissedWork.deleteMany({ where: { userId, workId } });
  }

  async clear(userId: string): Promise<void> {
    await this.prisma.dismissedWork.deleteMany({ where: { userId } });
  }

  private async workOf(productId: string): Promise<string> {
    if (!UUID.test(productId)) throw new NotFoundException(NO_BOOK);
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { workId: true },
    });
    if (!product) throw new NotFoundException(NO_BOOK);
    return product.workId;
  }
}
