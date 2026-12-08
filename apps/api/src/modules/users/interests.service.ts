import { BadRequestException, Injectable } from "@nestjs/common";
import type { Interests } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

const UNKNOWN_GENRE = "Unknown genre in the list.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 */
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
    if (genreIds.some((id) => !UUID.test(id))) throw unknownGenre();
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

function unknownGenre(): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    error: "Bad Request",
    message: UNKNOWN_GENRE,
    details: { fieldErrors: { genreIds: [UNKNOWN_GENRE] } },
  });
}
