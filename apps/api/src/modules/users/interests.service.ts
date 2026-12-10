import { Injectable } from "@nestjs/common";
import type { Interests } from "@shelfwise/shared";

import { fieldError } from "../../common/field-error.js";
import { isUuid } from "../../common/uuid.js";
import { PrismaService } from "../../prisma/prisma.service.js";

const UNKNOWN_GENRE = "Unknown genre in the list.";

@Injectable()
export class InterestsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<Interests> {
    const rows = await this.prisma.userInterest.findMany({
      where: { userId },
      orderBy: [{ createdAt: "asc" }, { genreId: "asc" }],
      select: { genreId: true },
    });
    return { genreIds: rows.map((r) => r.genreId) };
  }

  async replace(userId: string, { genreIds }: Interests): Promise<Interests> {
    if (genreIds.some((id) => !isUuid(id))) throw unknownGenre();
    const found = await this.prisma.genre.count({ where: { id: { in: genreIds } } });
    if (found !== genreIds.length) throw unknownGenre();

    // One timestamp per position keeps the picking order without a position column.
    const now = Date.now();
    await this.prisma.$transaction([
      this.prisma.userInterest.deleteMany({ where: { userId } }),
      this.prisma.userInterest.createMany({
        data: genreIds.map((genreId, i) => ({ userId, genreId, createdAt: new Date(now + i) })),
      }),
    ]);
    return this.get(userId);
  }
}

function unknownGenre() {
  return fieldError(400, "genreIds", UNKNOWN_GENRE);
}
