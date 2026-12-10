import { type BookInput, slugify } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";

/** The base, then the fallback, then the last of them numbered from 2. Slugs never change. */
export async function freeSlug(
  base: string,
  taken: (slug: string) => Promise<boolean>,
  second?: string,
): Promise<string> {
  const candidates = [base, ...(second ? [second] : [])];
  for (const slug of candidates) if (!(await taken(slug))) return slug;
  const stem = candidates[candidates.length - 1]!;
  for (let n = 2; ; n++) {
    const slug = `${stem}-${n}`;
    if (!(await taken(slug))) return slug;
  }
}

/** title-format, then with the ISBN's last four digits. */
export function freeBookSlug(
  tx: Prisma.TransactionClient,
  input: Pick<BookInput, "title" | "format" | "isbn">,
) {
  const base = `${slugify(input.title) || "book"}-${input.format.toLowerCase()}`;
  const taken = async (slug: string) =>
    Boolean(await tx.product.findUnique({ where: { slug }, select: { id: true } }));
  return freeSlug(base, taken, `${base}-${input.isbn.slice(-4)}`);
}
