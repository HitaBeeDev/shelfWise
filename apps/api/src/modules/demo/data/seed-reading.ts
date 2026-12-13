import type { Prisma } from "../../../generated/prisma/client.js";
import type { DemoBook, DemoBooks } from "./demo-books.js";
import { dateOnly, daysBefore, finishedThisYear } from "./demo-days.js";

type Tx = Prisma.TransactionClient;

const READING_GOAL = 12;
const READING_DAYS = 9;
const RATINGS = [4, 5, 5, 4, 5, 4];
const PROGRESS = [0.62, 0.35, 0.12];
const NOTES = [
  "Read it in one weekend.",
  "Lend this one to a friend.",
  null,
  "The ending stayed with me for days.",
  null,
  "Book club pick.",
];

/** The challenge's progress is computed from these finish dates, never stored. */
export async function seedReading(tx: Tx, userId: string, books: DemoBooks, now: Date) {
  const finished = finishedThisYear(now, books.read.length);
  const entry = (book: DemoBook) => ({ userId, productId: book.id, workId: book.workId });
  await tx.shelfEntry.createMany({
    data: [
      ...books.shelfToRead.map((book, i) => ({
        ...entry(book),
        status: "WANT_TO_READ" as const,
        owned: i < 2,
        addedAt: daysBefore(now, 5 + i * 6),
      })),
      ...books.reading.map((book, i) => ({
        ...entry(book),
        status: "READING" as const,
        owned: true,
        startedOn: dateOnly(daysBefore(now, 4 + i * 5)),
        currentPage: Math.round(book.pages * (PROGRESS[i] ?? 0.1)),
        addedAt: daysBefore(now, 4 + i * 5),
      })),
      ...books.read.map((book, i) => ({
        ...entry(book),
        status: "READ" as const,
        owned: true,
        startedOn: daysBefore(finished[i]!, READING_DAYS),
        finishedOn: finished[i]!,
        rating: RATINGS[i] ?? 4,
        notes: NOTES[i] ?? null,
        addedAt: daysBefore(finished[i]!, READING_DAYS),
      })),
    ],
  });
  await tx.readingGoal.create({
    data: { userId, year: dateOnly(now).getUTCFullYear(), target: READING_GOAL },
    select: { userId: true },
  });
}
