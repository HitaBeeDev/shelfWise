import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { type BookSeed, bookSeedSchema } from "@shelfwise/shared";

const BOOKS_FILE = fileURLToPath(
  new URL("../../../../data/raw/normalized/books.json", import.meta.url),
);

export function loadBooks(): BookSeed[] {
  if (!existsSync(BOOKS_FILE)) {
    throw new Error(
      `${BOOKS_FILE} not found. From the repo root, run pnpm fetch:sources and pnpm normalize first.`,
    );
  }
  const raw = JSON.parse(readFileSync(BOOKS_FILE, "utf8")) as unknown[];
  // The normalizer already validated them; this catches a stale or hand-edited file.
  return raw.map((book, i) => {
    const parsed = bookSeedSchema.safeParse(book);
    if (!parsed.success)
      throw new Error(`books.json[${i}] is not a valid BookSeed: ${parsed.error.message}`);
    return parsed.data;
  });
}
