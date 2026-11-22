import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { FOLLOWED_AUTHORS_MAX, type FollowedAuthors, type FollowStatus } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { readPhoto } from "./author-row.js";

const NO_AUTHOR = "No author with that address.";
export const FOLLOWING_FULL = `You follow ${FOLLOWED_AUTHORS_MAX} authors already. Unfollow some first.`;

/**
 * ★ Following authors (CHECKLIST 25.5), signed-in readers only. Follow and unfollow are
 * idempotent (a double click or a retry can't fail or duplicate). The emails themselves
 * are NewBookNoticesService's (inventory), sent when a new book of theirs arrives.
 */
@Injectable()
export class AuthorFollowsService {
  constructor(private readonly prisma: PrismaService) {}

  async status(userId: string, slug: string): Promise<FollowStatus> {
    const authorId = await this.authorId(slug);
    const row = await this.prisma.authorFollow.findUnique({
      where: { userId_authorId: { userId, authorId } },
      select: { createdAt: true },
    });
    return { following: row !== null };
  }

  async follow(userId: string, slug: string): Promise<void> {
    const authorId = await this.authorId(slug);
    const already = await this.prisma.authorFollow.findUnique({
      where: { userId_authorId: { userId, authorId } },
      select: { createdAt: true },
    });
    if (already) return;
    if ((await this.prisma.authorFollow.count({ where: { userId } })) >= FOLLOWED_AUTHORS_MAX) {
      throw new ConflictException(FOLLOWING_FULL);
    }
    await this.prisma.authorFollow.createMany({
      data: { userId, authorId },
      skipDuplicates: true, // two clicks at once are one follow
    });
  }

  async unfollow(userId: string, slug: string): Promise<void> {
    const authorId = await this.authorId(slug);
    await this.prisma.authorFollow.deleteMany({ where: { userId, authorId } });
  }

  async list(userId: string): Promise<FollowedAuthors> {
    const rows = await this.prisma.authorFollow.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { authorId: "asc" }],
      select: {
        createdAt: true,
        author: {
          select: {
            slug: true,
            name: true,
            photo: true,
            _count: { select: { products: { where: { product: { isActive: true } } } } },
          },
        },
      },
    });
    return {
      items: rows.map(({ createdAt, author }) => ({
        followedAt: createdAt.toISOString(),
        author: { slug: author.slug, name: author.name, photo: readPhoto(author.photo) },
        bookCount: author._count.products,
      })),
    };
  }

  private async authorId(slug: string): Promise<string> {
    const author = await this.prisma.author.findUnique({ where: { slug }, select: { id: true } });
    if (!author) throw new NotFoundException(NO_AUTHOR);
    return author.id;
  }
}
