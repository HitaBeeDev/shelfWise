import { Injectable, NotFoundException } from "@nestjs/common";
import {
  type Author,
  type AuthorInput,
  type AuthorRef,
  cacheTags,
  slugify,
} from "@shelfwise/shared";

import { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import { escapeLike } from "../../../common/sql.js";
import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { EmbeddingsQueue } from "../../../queues/embeddings.queue.js";
import { authorSelect, toAuthor } from "../../authors/author-row.js";
import { authorNamesFrom } from "../../products/author-names.js";
import { freeSlug } from "./catalog-slugs.js";

const AUTHOR_PICKER_LIMIT = 10;
const AUTHOR_SIMILARITY = 0.4;

/** The author picker and author edits. */
@Injectable()
export class AdminAuthorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheInvalidationService,
    private readonly embeddings: EmbeddingsQueue,
  ) {}

  /** Exact name first, then containing, then close spellings. */
  async searchAuthors(q: string): Promise<{ items: AuthorRef[] }> {
    const text = q.trim();
    const contains = `%${escapeLike(text)}%`;
    const items = await this.prisma.$queryRaw<AuthorRef[]>`
      SELECT a.id::text, a.slug, a.name
      FROM authors a
      WHERE a.name ILIKE ${contains} OR word_similarity(${text}, a.name) >= ${AUTHOR_SIMILARITY}
      ORDER BY lower(a.name) = lower(${text}) DESC,
               a.name ILIKE ${contains} DESC,
               word_similarity(${text}, a.name) DESC,
               a.name, a.id
      LIMIT ${AUTHOR_PICKER_LIMIT}
    `;
    return { items };
  }

  async createAuthor(input: AuthorInput): Promise<Author> {
    const slug = await freeSlug(slugify(input.name) || "author", async (s) =>
      Boolean(await this.prisma.author.findUnique({ where: { slug: s }, select: { id: true } })),
    );
    const author = await this.prisma.author.create({
      data: { slug, name: input.name, bio: input.bio },
      select: authorSelect,
    });
    await this.cache.invalidate([cacheTags.author(slug)]);
    return toAuthor(author);
  }

  /**
   * Rewrites `authorNames` on every credited edition in the same transaction, so search
   * never shows the old name.
   */
  async updateAuthor(id: string, input: Partial<AuthorInput>): Promise<Author> {
    if (!isUuid(id)) throw new NotFoundException("No author with that id.");
    const renamed: string[] = [];
    const author = await this.prisma.$transaction(async (tx) => {
      const before = await tx.author.findUnique({ where: { id }, select: { name: true } });
      if (!before) throw new NotFoundException("No author with that id.");
      const author = await tx.author.update({ where: { id }, data: input, select: authorSelect });
      if (input.name !== undefined && input.name !== before.name) {
        const products = await tx.product.findMany({
          where: { authors: { some: { authorId: id } } },
          select: {
            id: true,
            authors: { select: { position: true, author: { select: { name: true } } } },
          },
        });
        for (const p of products) {
          renamed.push(p.id);
          await tx.product.update({
            where: { id: p.id },
            data: {
              authorNames: authorNamesFrom(
                p.authors.map((c) => ({ name: c.author.name, position: c.position })),
              ),
            },
            select: { id: true },
          });
        }
      }
      return author;
    });
    await this.cache.invalidate([cacheTags.author(author.slug), cacheTags.books]);
    await this.embeddings.enqueueIfChanged(renamed);
    return toAuthor(author);
  }
}
