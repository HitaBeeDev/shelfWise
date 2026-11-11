import { Injectable } from "@nestjs/common";
import type { GenreTree } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

type GenreRow = { id: string; slug: string; name: string; parentId: string | null };

/**
 * Builds the one-level tree. Counts are active books, sold-out included (as the mock
 * does); a parent also counts its children's books. Sorted by name.
 */
export function buildGenreTree(genres: GenreRow[], counts: Map<string, number>): GenreTree {
  const byName = (a: GenreRow, b: GenreRow) => a.name.localeCompare(b.name, "en");
  const own = (id: string) => counts.get(id) ?? 0;
  return genres
    .filter((g) => g.parentId === null)
    .sort(byName)
    .map((parent) => {
      const children = genres
        .filter((g) => g.parentId === parent.id)
        .sort(byName)
        .map((child) => ({ ...child, bookCount: own(child.id) }));
      return {
        ...parent,
        bookCount: own(parent.id) + children.reduce((sum, c) => sum + c.bookCount, 0),
        children,
      };
    });
}

@Injectable()
export class GenresService {
  constructor(private readonly prisma: PrismaService) {}

  async tree(): Promise<GenreTree> {
    const [genres, groups] = await Promise.all([
      this.prisma.genre.findMany({ select: { id: true, slug: true, name: true, parentId: true } }),
      this.prisma.product.groupBy({
        by: ["genreId"],
        where: { isActive: true },
        _count: { _all: true },
      }),
    ]);
    return buildGenreTree(genres, new Map(groups.map((g) => [g.genreId, g._count._all])));
  }
}
