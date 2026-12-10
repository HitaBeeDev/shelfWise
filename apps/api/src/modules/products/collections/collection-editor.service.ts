import { Injectable, NotFoundException } from "@nestjs/common";
import { type AdminCollection, cacheTags, type CollectionInput } from "@shelfwise/shared";

import { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import { fieldError } from "../../../common/field-error.js";
import { isUuid } from "../../../common/uuid.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { isUniqueViolation } from "../../../prisma/prisma-errors.js";
import { AdminCollectionsService, collectionIdOr404 } from "./admin-collections.service.js";
import { fromDay } from "./collection-dates.js";
import { NOT_FOUND } from "./collection-views.js";

/** Writes collections; every change clears the storefront's cached collections. */
@Injectable()
export class CollectionEditor {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheInvalidationService,
    private readonly collections: AdminCollectionsService,
  ) {}

  async create(input: CollectionInput): Promise<AdminCollection> {
    await this.checkBooks(input);
    const id = await this.write(async (tx) => {
      const row = await tx.collection.create({ data: fields(input), select: { id: true } });
      await tx.collectionItem.createMany({ data: items(row.id, input) });
      return row.id;
    });
    await this.cache.invalidate([cacheTags.collections]);
    return this.collections.get(id);
  }

  async update(id: string, input: CollectionInput): Promise<AdminCollection> {
    await this.collections.get(id);
    await this.checkBooks(input);
    await this.write(async (tx) => {
      await tx.collection.update({ where: { id }, data: fields(input), select: { id: true } });
      await tx.collectionItem.deleteMany({ where: { collectionId: id } });
      await tx.collectionItem.createMany({ data: items(id, input) });
    });
    await this.cache.invalidate([cacheTags.collections]);
    return this.collections.get(id);
  }

  async remove(id: string): Promise<void> {
    const { count } = await this.prisma.collection.deleteMany({
      where: { id: collectionIdOr404(id) },
    });
    if (count === 0) throw new NotFoundException(NOT_FOUND);
    await this.cache.invalidate([cacheTags.collections]);
  }

  private async checkBooks(input: CollectionInput): Promise<void> {
    const ids = input.books.map((b) => b.productId);
    if (ids.some((id) => !isUuid(id))) throw fieldError(400, "books", "Unknown book in the list.");
    const found = await this.prisma.product.count({ where: { id: { in: ids } } });
    if (found !== ids.length) throw fieldError(400, "books", "Unknown book in the list.");
  }

  private async write<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(fn);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw fieldError(409, "slug", "Another collection already uses this address.");
      }
      throw error;
    }
  }
}

const fields = (input: CollectionInput) => ({
  kind: input.kind,
  title: input.title,
  slug: input.slug,
  description: input.description || null,
  startsOn: fromDay(input.startsOn),
  endsOn: fromDay(input.endsOn),
});

const items = (collectionId: string, input: CollectionInput) =>
  input.books.map((b, position) => ({
    collectionId,
    productId: b.productId,
    position,
    note: b.note || null,
  }));
