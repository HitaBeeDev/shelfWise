import type { BookInput } from "@shelfwise/shared";

import { fieldError } from "../../../common/field-error.js";
import { isUuid } from "../../../common/uuid.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { authorNamesFrom } from "../../products/author-names.js";

type Tx = Prisma.TransactionClient;

export const ISBN_TAKEN = "A book with this ISBN already exists.";

/* What the book form refers to must exist; each failure is shown on its field. */

export async function assertIsbnFree(tx: Tx, isbn: string, exceptId?: string): Promise<void> {
  const other = await tx.product.findUnique({ where: { isbn }, select: { id: true } });
  if (other && other.id !== exceptId) throw fieldError(409, "isbn", ISBN_TAKEN);
}

export async function assertGenre(tx: Tx, genreId: string): Promise<void> {
  const genre =
    isUuid(genreId) &&
    (await tx.genre.findUnique({ where: { id: genreId }, select: { id: true } }));
  if (!genre) throw fieldError(400, "genreId", "Choose a genre from the list.");
}

/** The credit rows in form order, and the authorNames line built from them. */
export async function bookCredits(tx: Tx, authors: BookInput["authors"]) {
  const pairs = new Set(authors.map((a) => `${a.authorId}:${a.role}`));
  if (pairs.size !== authors.length) {
    throw fieldError(400, "authors", "Each author can have each role only once.");
  }
  const ids = [...new Set(authors.map((a) => a.authorId))];
  const found = ids.every((id) => isUuid(id))
    ? await tx.author.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })
    : [];
  const names = new Map(found.map((a) => [a.id, a.name]));
  if (names.size !== ids.length) throw fieldError(400, "authors", "Choose authors from the list.");
  const rows = authors.map((a, position) => ({ authorId: a.authorId, role: a.role, position }));
  return {
    rows,
    authorNames: authorNamesFrom(
      rows.map((r) => ({ name: names.get(r.authorId)!, position: r.position })),
    ),
  };
}

/** A new work from a title, or an existing one by id. */
export async function resolveWork(tx: Tx, work: BookInput["work"]): Promise<string> {
  if ("title" in work) {
    return (await tx.work.create({ data: { title: work.title }, select: { id: true } })).id;
  }
  const found =
    isUuid(work.id) && (await tx.work.findUnique({ where: { id: work.id }, select: { id: true } }));
  if (!found) throw fieldError(400, "work", "Choose a work from the list.");
  return work.id;
}
