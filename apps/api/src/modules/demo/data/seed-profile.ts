import type { Prisma } from "../../../generated/prisma/client.js";
import { HOME, WORK } from "./demo-addresses.js";
import type { DemoBooks } from "./demo-books.js";
import { daysBefore } from "./demo-days.js";

type Tx = Prisma.TransactionClient;

const INTERESTS = ["literary", "mystery", "fantasy", "science-fiction"];
const FOLLOWED_AUTHORS = 5;

export async function seedProfile(tx: Tx, userId: string, books: DemoBooks, now: Date) {
  await tx.savedAddress.createMany({
    data: [
      { userId, label: "Home", ...HOME, isDefault: true, createdAt: daysBefore(now, 90) },
      { userId, label: "Work", ...WORK, createdAt: daysBefore(now, 30) },
    ],
  });
  const genres = await tx.genre.findMany({
    where: { slug: { in: INTERESTS } },
    select: { id: true },
  });
  await tx.userInterest.createMany({ data: genres.map(({ id }) => ({ userId, genreId: id })) });

  const authors = [...books.read, ...books.reading].flatMap((b) => b.authors.slice(0, 1));
  const authorIds = [...new Set(authors.map((a) => a.authorId))].slice(0, FOLLOWED_AUTHORS);
  await tx.authorFollow.createMany({
    data: authorIds.map((authorId, i) => ({
      userId,
      authorId,
      createdAt: daysBefore(now, 3 + i * 8),
    })),
  });
  await tx.recentlyViewed.createMany({
    data: books.viewed.map((book, i) => ({
      userId,
      productId: book.id,
      viewedAt: new Date(now.getTime() - (i + 1) * 3_600_000),
    })),
  });
}
