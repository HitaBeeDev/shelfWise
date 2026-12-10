import { Injectable, NotFoundException } from "@nestjs/common";
import type { Collection, CollectionList } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { berlinToday, liveWhere } from "./collection-dates.js";
import { KIND_ORDER, NOT_FOUND, publicSelect, toPublic } from "./collection-views.js";

/** The collections the storefront shows on a given Berlin day. */
@Injectable()
export class CollectionsService {
  constructor(private readonly prisma: PrismaService) {}

  async live(day = berlinToday()): Promise<CollectionList> {
    const rows = await this.prisma.collection.findMany({
      where: liveWhere(day),
      orderBy: [{ startsOn: { sort: "desc", nulls: "last" } }, { title: "asc" }],
      select: publicSelect,
    });
    const items = rows
      .filter((r) => r.items.length > 0) // an empty shelf isn't worth a heading
      .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind])
      .map(toPublic);
    return { items };
  }

  async get(slug: string, day = berlinToday()): Promise<Collection> {
    const row = await this.prisma.collection.findFirst({
      where: { slug, ...liveWhere(day) },
      select: publicSelect,
    });
    // Same 404 as unknown, so no early peeks.
    if (!row) throw new NotFoundException(NOT_FOUND);
    return toPublic(row);
  }
}
