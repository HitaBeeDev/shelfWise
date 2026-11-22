import { Injectable, NotFoundException } from "@nestjs/common";
import type { SeriesDetail, SeriesOwned } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "./product-summary.js";
import { buildSeriesPage, ownedPositions } from "./series-page.js";

/** Orders whose money was taken (the same rule as "next in a series you own"). */
const PAID_OR_LATER = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"] as const;
const NOT_FOUND = "No series with that address.";

/** ★ Series pages and "you own volumes 1–3" (CHECKLIST 25.5). */
@Injectable()
export class SeriesService {
  constructor(private readonly prisma: PrismaService) {}

  async get(slug: string): Promise<SeriesDetail> {
    const series = await this.prisma.series.findUnique({
      where: { slug },
      select: {
        slug: true,
        name: true,
        works: {
          select: {
            id: true,
            title: true,
            seriesPosition: true,
            seriesReadingPosition: true,
            seriesCovers: true,
            editions: { where: { isActive: true }, select: summarySelect },
          },
        },
      },
    });
    if (!series) throw new NotFoundException(NOT_FOUND);
    return buildSeriesPage(
      series,
      series.works.map((w) => ({
        workId: w.id,
        // The work's original title; each edition card shows its own (translated) title.
        title: w.title,
        position: w.seriesPosition,
        readingPosition: w.seriesReadingPosition,
        covers: w.seriesCovers,
        books: w.editions.map(toSummary),
      })),
    );
  }

  async owned(userId: string, slug: string): Promise<SeriesOwned> {
    const series = await this.prisma.series.findUnique({ where: { slug }, select: { id: true } });
    if (!series) throw new NotFoundException(NOT_FOUND);
    const works = await this.prisma.work.findMany({
      where: {
        seriesId: series.id,
        editions: {
          some: {
            orderItems: { some: { order: { userId, status: { in: [...PAID_OR_LATER] } } } },
          },
        },
      },
      orderBy: { id: "asc" },
      select: { id: true, seriesPosition: true, seriesCovers: true },
    });
    return {
      positions: ownedPositions(
        works.map((w) => ({ position: w.seriesPosition, covers: w.seriesCovers })),
      ),
      workIds: works.map((w) => w.id),
    };
  }
}
