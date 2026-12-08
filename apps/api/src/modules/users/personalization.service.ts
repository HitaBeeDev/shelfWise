import { Injectable } from "@nestjs/common";
import type { Personalization } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

/**
 * Consent to personalised suggestions (GDPR Art. 6 (1) (a) and 7), off by default.
 * Withdrawing is as easy as giving it (Art. 7 (3)). Withdrawing stops the processing but
 * deletes nothing: purchases are needed for orders, and interests are the reader's own
 * settings.
 */
@Injectable()
export class PersonalizationService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<Personalization> {
    const { personalizedAt } = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { personalizedAt: true },
    });
    return { enabled: personalizedAt !== null, since: personalizedAt?.toISOString() ?? null };
  }

  async update(userId: string, enabled: boolean): Promise<Personalization> {
    if (enabled) {
      await this.prisma.user.updateMany({
        where: { id: userId, personalizedAt: null },
        data: { personalizedAt: new Date() },
      });
    } else {
      await this.prisma.user.update({
        where: { id: userId },
        data: { personalizedAt: null },
        select: { id: true },
      });
    }
    return this.get(userId);
  }
}
