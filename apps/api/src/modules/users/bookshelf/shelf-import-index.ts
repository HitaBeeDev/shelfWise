import type { Prisma } from "../../../generated/prisma/client.js";
import { outsideKey } from "./bookshelf-rules.js";

export const knownSelect = {
  id: true,
  workId: true,
  title: true,
  author: true,
  isbn: true,
  status: true,
  owned: true,
  startedOn: true,
  finishedOn: true,
  rating: true,
  notes: true,
  tags: true,
} satisfies Prisma.ShelfEntrySelect;

export type KnownEntry = Prisma.ShelfEntryGetPayload<{ select: typeof knownSelect }>;

/**
 * The shelf's entries during an import: shop books by work, books from elsewhere by ISBN
 * or by title and author, so a file can't add the same book twice.
 */
export class ShelfIndex {
  private readonly byWork = new Map<string, KnownEntry>();
  private readonly byOutside = new Map<string, KnownEntry>();

  constructor(entries: KnownEntry[]) {
    entries.forEach((e) => this.remember(e));
  }

  remember(entry: KnownEntry): void {
    if (entry.workId) {
      this.byWork.set(entry.workId, entry);
      return;
    }
    this.byOutside.set(outsideKey(entry.title ?? "", entry.author ?? ""), entry);
    if (entry.isbn) this.byOutside.set(`isbn:${entry.isbn}`, entry);
  }

  find(
    row: { isbn: string | null; title: string; author: string },
    workId: string | undefined,
  ): KnownEntry | undefined {
    if (workId) return this.byWork.get(workId);
    return (
      (row.isbn ? this.byOutside.get(`isbn:${row.isbn}`) : undefined) ??
      this.byOutside.get(outsideKey(row.title, row.author))
    );
  }
}
