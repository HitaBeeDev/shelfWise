import type { Prisma } from "../../../generated/prisma/client.js";
import type { DemoBook, DemoBooks } from "./demo-books.js";
import { daysBefore } from "./demo-days.js";

type Tx = Prisma.TransactionClient;

async function createList(
  tx: Tx,
  userId: string,
  list: { name: string; isDefault?: boolean; books: DemoBook[]; createdAt: Date },
) {
  await tx.wishlist.create({
    data: {
      userId,
      name: list.name,
      isDefault: list.isDefault ?? false,
      createdAt: list.createdAt,
      items: {
        create: list.books.map((book, i) => ({
          productId: book.id,
          lastPriceCents: book.priceCents,
          addedAt: new Date(list.createdAt.getTime() + i * 60_000),
        })),
      },
    },
    select: { id: true },
  });
}

export async function seedWishlists(tx: Tx, userId: string, books: DemoBooks, now: Date) {
  const list = (name: string, shelf: DemoBook[], days: number, isDefault = false) =>
    createList(tx, userId, { name, books: shelf, createdAt: daysBefore(now, days), isDefault });
  await list("Want to Read", books.wantToRead, 60, true);
  await list("Modern Classics", books.modernClassics, 40);
  await list("Next Reads", books.nextReads, 12);
}

export async function seedCart(tx: Tx, userId: string, books: DemoBooks) {
  await tx.cart.create({
    data: {
      userId,
      items: {
        create: books.cart.map((book) => ({
          productId: book.id,
          seenPriceCents: book.priceCents,
        })),
      },
    },
    select: { id: true },
  });
}
