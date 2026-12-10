import { Injectable, NotFoundException } from "@nestjs/common";
import type { Dismissals } from "@shelfwise/shared";

import { isUuid } from "../../common/uuid.js";
import { PrismaService } from "../../prisma/prisma.service.js";
const NO_BOOK = "No book with that id.";

/**
 * Stored per work, so marking one edition hides them all.
 */
@Injectable()
export class DismissalsService {
  constructor(private readonly prisma: PrismaService) {}

  async count(userId: string): Promise<Dismissals> {
    return { count: await this.prisma.dismissedWork.count({ where: { userId } }) };
  }

  /** Idempotent, including for another edition of the same work. */
  async dismiss(userId: string, productId: string): Promise<void> {
    const workId = await this.workOf(productId);
    await this.prisma.dismissedWork.upsert({
      where: { userId_workId: { userId, workId } },
      create: { userId, workId },
      update: {},
      select: { workId: true },
    });
  }

  /** Idempotent. */
  async undismiss(userId: string, productId: string): Promise<void> {
    const workId = await this.workOf(productId);
    await this.prisma.dismissedWork.deleteMany({ where: { userId, workId } });
  }

  async clear(userId: string): Promise<void> {
    await this.prisma.dismissedWork.deleteMany({ where: { userId } });
  }

  private async workOf(productId: string): Promise<string> {
    if (!isUuid(productId)) throw new NotFoundException(NO_BOOK);
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { workId: true },
    });
    if (!product) throw new NotFoundException(NO_BOOK);
    return product.workId;
  }
}
