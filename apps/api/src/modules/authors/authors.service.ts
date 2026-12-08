import { Injectable, NotFoundException } from "@nestjs/common";
import type { AuthorDetail } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";
import { authorSelect, toAuthor } from "./author-row.js";

@Injectable()
export class AuthorsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Every active edition they're credited on in any role, sold out ones included.
   */
  async get(slug: string): Promise<AuthorDetail> {
    const author = await this.prisma.author.findUnique({
      where: { slug },
      select: authorSelect,
    });
    if (!author) throw new NotFoundException("No author with that slug.");
    const books = await this.prisma.product.findMany({
      where: { isActive: true, authors: { some: { authorId: author.id } } },
      select: summarySelect,
      orderBy: [{ publishedYear: "desc" }, { id: "asc" }],
    });
    const workIds = [...new Set(books.map((b) => b.workId))];
    const volumes =
      workIds.length === 0
        ? []
        : await this.prisma.work.findMany({
            where: { id: { in: workIds }, seriesPosition: { not: null } },
            select: {
              id: true,
              seriesPosition: true,
              seriesReadingPosition: true,
              series: { select: { slug: true, name: true } },
            },
          });
    return { ...toAuthor(author), books: books.map(toSummary), series: groupSeries(volumes) };
  }
}

interface VolumeRow {
  id: string;
  seriesPosition: number | null;
  seriesReadingPosition: number | null;
  series: { slug: string; name: string } | null;
}

/**
 * Works in reading order: the story's order where it differs, else by number.
 */
export function groupSeries(volumes: VolumeRow[]): AuthorDetail["series"] {
  const bySlug = new Map<string, { name: string; works: VolumeRow[] }>();
  for (const v of volumes) {
    if (!v.series || v.seriesPosition === null) continue;
    const entry = bySlug.get(v.series.slug) ?? { name: v.series.name, works: [] };
    entry.works.push(v);
    bySlug.set(v.series.slug, entry);
  }
  const order = (v: VolumeRow) => v.seriesReadingPosition ?? v.seriesPosition ?? 0;
  return [...bySlug.entries()]
    .map(([slug, { name, works }]) => ({
      slug,
      name,
      workIds: works.toSorted((a, b) => order(a) - order(b)).map((w) => w.id),
    }))
    .toSorted((a, b) => a.name.localeCompare(b.name));
}
