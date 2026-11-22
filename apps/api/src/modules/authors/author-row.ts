import { type Author, type AuthorPhoto, authorPhotoSchema } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";

/** Every column an `Author` response needs (author page, admin create / edit). */
export const authorSelect = {
  id: true,
  slug: true,
  name: true,
  openLibraryKey: true,
  bio: true,
  photo: true,
} as const satisfies Prisma.AuthorSelect;

type AuthorRow = Prisma.AuthorGetPayload<{ select: typeof authorSelect }>;

/**
 * The row as the contract's `Author`. The photo is JSON written by the seed; one that no
 * longer fits `authorPhotoSchema` (a licence field renamed, a non-Commons URL) is shown
 * as no photo rather than breaking the author page.
 */
export function toAuthor(row: AuthorRow): Author {
  return { ...row, photo: readPhoto(row.photo) };
}

/** The stored photo JSON, or null when there's none or it doesn't fit the schema. */
export function readPhoto(json: Prisma.JsonValue): AuthorPhoto | null {
  const photo = authorPhotoSchema.safeParse(json);
  return photo.success ? photo.data : null;
}
