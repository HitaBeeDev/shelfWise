import { Injectable } from "@nestjs/common";
import { cacheTags, type Work, type WorkInput } from "@shelfwise/shared";

import { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { workSelect } from "./admin-book-select.js";

/** Works group a book's editions and translations. */
@Injectable()
export class AdminWorksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheInvalidationService,
  ) {}

  async createWork(input: WorkInput): Promise<Work> {
    const work = await this.prisma.work.create({ data: input, select: workSelect });
    await this.cache.invalidate([cacheTags.work(work.id)]);
    return work;
  }
}
