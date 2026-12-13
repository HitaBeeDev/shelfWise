import type { Prisma } from "../../../generated/prisma/client.js";
import { pickDemoBooks } from "./demo-books.js";
import { demoOrders } from "./demo-orders.js";
import { seedCart, seedWishlists } from "./seed-collections.js";
import { seedCredit } from "./seed-credit.js";
import { seedOrder } from "./seed-orders.js";
import { seedProfile } from "./seed-profile.js";
import { seedReading } from "./seed-reading.js";
import { seedSupport } from "./seed-support.js";

/** The starting data of every demo visitor, written to their own rows. */
export async function fillDemoAccount(
  tx: Prisma.TransactionClient,
  userId: string,
  now: Date,
): Promise<void> {
  const books = await pickDemoBooks(tx);
  await seedWishlists(tx, userId, books, now);
  await seedReading(tx, userId, books, now);
  await seedProfile(tx, userId, books, now);
  await seedCart(tx, userId, books);
  await seedCredit(tx, userId, now);
  const orderIds: string[] = [];
  for (const order of demoOrders(books).filter((o) => o.books.length > 0)) {
    orderIds.push(await seedOrder(tx, userId, order, now));
  }
  await seedSupport(tx, userId, orderIds[0], now);
}
