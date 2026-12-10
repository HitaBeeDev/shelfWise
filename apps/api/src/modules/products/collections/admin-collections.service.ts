import { Injectable, NotFoundException } from "@nestjs/common";
import type { AdminCollection, AdminCollectionList } from "@shelfwise/shared";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { berlinToday } from "./collection-dates.js";
import { adminSelect, KIND_ORDER, NOT_FOUND, toAdmin } from "./collection-views.js";

/** Every collection, live or not, as the admin edits it. */
@Injectable()
export class AdminCollectionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(day = berlinToday()): Promise<AdminCollectionList> {
    const rows = await this.prisma.collection.findMany({
      select: { ...adminSelect, items: false, _count: { select: { items: true } } },
    });
    const items = rows
      .map(({ _count, ...row }) => {
        const { books: _books, ...rest } = toAdmin({ ...row, items: [] }, day);
        return { ...rest, bookCount: _count.items };
      })
      .sort(
        (a, b) =>
          Number(b.live) - Number(a.live) ||
          KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
          (b.startsOn ?? "").localeCompare(a.startsOn ?? "") ||
          a.title.localeCompare(b.title),
      );
    return { items };
  }

  async get(id: string): Promise<AdminCollection> {
    const row = await this.prisma.collection.findUnique({
      where: { id: collectionIdOr404(id) },
      select: adminSelect,
    });
    if (!row) throw new NotFoundException(NOT_FOUND);
    return toAdmin(row, berlinToday());
  }
}

export function collectionIdOr404(id: string): string {
  if (!isUuid(id)) throw new NotFoundException(NOT_FOUND);
  return id;
}
