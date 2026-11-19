import { Injectable } from "@nestjs/common";
import type { Personalization } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

/**
 * ★ Consent to personalised suggestions (CHECKLIST 25.2, GDPR Art. 6 (1) (a) and 7).
 * Off by default. While off, PersonalShelvesService uses none of the reader's activity
 * and the homepage shows the generic sections only. Switching on records when; switching
 * off withdraws consent at once (as easy as giving it, Art. 7 (3)). The data itself stays:
 * purchases are needed for orders, interests and "Not interested" are the reader's own
 * settings; it just isn't used for suggestions.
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

  /** Switching on again keeps the first consent's time; off clears it. */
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
