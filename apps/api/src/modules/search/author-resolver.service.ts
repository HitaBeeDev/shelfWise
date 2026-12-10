import { Injectable } from "@nestjs/common";
import type { AuthorRef } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

/** Turns the "by X" words of a query into the closest author by trigram similarity. */
@Injectable()
export class AuthorResolver {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(text: string): Promise<AuthorRef | null> {
    const rows = await this.prisma.$queryRaw<AuthorRef[]>`
      SELECT a.id::text, a.slug, a.name
      FROM authors a
      WHERE ${text} <% a.name
      ORDER BY word_similarity(${text}, a.name) DESC, a.id
      LIMIT 1`;
    return rows[0] ?? null;
  }
}
