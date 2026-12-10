import { Injectable } from "@nestjs/common";
import type { CatalogFacets } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { genreWhere } from "./catalog-where.js";

/** German collation: "Ü" sorts with "U". */
const byName = (a: string, b: string) => a.localeCompare(b, "de", { sensitivity: "base" });

/** Publisher and author filter options for the catalog sidebar. */
@Injectable()
export class CatalogFacetsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Counts editions, as the catalog lists them, and authors only, not translators. */
  async facets(genre?: string): Promise<CatalogFacets> {
    const where: Prisma.ProductWhereInput = {
      isActive: true,
      stock: { gt: 0 },
      ...(genre && genreWhere(genre)),
    };
    const [publishers, authorCounts] = await Promise.all([
      this.prisma.product.groupBy({ by: ["publisher"], where, _count: { _all: true } }),
      this.prisma.productAuthor.groupBy({
        by: ["authorId"],
        where: { role: "AUTHOR", product: where },
        _count: { _all: true },
      }),
    ]);
    const authors = await this.prisma.author.findMany({
      where: { id: { in: authorCounts.map((row) => row.authorId) } },
      select: { id: true, slug: true, name: true },
    });
    const countOf = new Map(authorCounts.map((row) => [row.authorId, row._count._all]));
    return {
      publishers: publishers
        .map((row) => ({ name: row.publisher, count: row._count._all }))
        .sort((a, b) => byName(a.name, b.name)),
      authors: authors
        .map((a) => ({ slug: a.slug, name: a.name, count: countOf.get(a.id) ?? 0 }))
        .sort((a, b) => byName(a.name, b.name)),
    };
  }
}
