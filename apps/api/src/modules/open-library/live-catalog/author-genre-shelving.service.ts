import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../../prisma/prisma.service.js";
import type { ProviderBook } from "../book-provider.js";
import { BroadShelfClassifier } from "../shelve.js";

const BROAD_GENRES = new Set(["fiction", "non-fiction"]);

/**
 * Books without subjects (common for German editions) take their author's usual genre,
 * else fiction or non-fiction by similarity when the lead is clear. Shelving is the
 * shop's call, not bibliographic data, so a book with no lead isn't saved.
 */
@Injectable()
export class AuthorGenreShelving {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shelves: BroadShelfClassifier,
  ) {}

  async shelve(books: ProviderBook[]): Promise<ProviderBook[]> {
    if (books.every((b) => b.genre)) return books;
    const votes = new Map<string, Map<string, number>>();
    const vote = (author: string, genre: string) => {
      const counts = votes.get(author) ?? new Map<string, number>();
      counts.set(genre, (counts.get(genre) ?? 0) + 1);
      votes.set(author, counts);
    };
    for (const book of books) {
      if (book.genre && !BROAD_GENRES.has(book.genre))
        book.authors.forEach((a) => vote(a.name, book.genre!));
    }
    const missing = [
      ...new Set(books.filter((b) => !b.genre).flatMap((b) => b.authors.map((a) => a.name))),
    ].filter((name) => !votes.has(name));
    if (missing.length > 0) {
      const rows = await this.prisma.productAuthor.findMany({
        where: { role: "AUTHOR", author: { name: { in: missing } } },
        select: {
          author: { select: { name: true } },
          product: { select: { genre: { select: { slug: true } } } },
        },
        take: 500,
      });
      rows.forEach((r) => {
        if (!BROAD_GENRES.has(r.product.genre.slug)) vote(r.author.name, r.product.genre.slug);
      });
    }
    const best = (author: string) =>
      [...(votes.get(author) ?? new Map<string, number>())].sort((a, b) => b[1] - a[1])[0]?.[0] ??
      null;
    const byAuthor = books.map((book) => {
      if (book.genre) return book;
      const genre = book.authors.map((a) => best(a.name)).find(Boolean) ?? null;
      return genre ? { ...book, genre } : book;
    });
    const left = byAuthor.filter((b) => !b.genre);
    if (left.length === 0) return byAuthor;
    const shelves = await this.shelves.classify(left);
    const decided = new Map(left.map((book, i) => [book.isbn, shelves[i]]));
    return byAuthor.map((book) => {
      const shelf = book.genre ? null : decided.get(book.isbn);
      return shelf ? { ...book, genre: shelf } : book;
    });
  }
}
