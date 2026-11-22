import { type Author, authorPhotoSchema } from "@shelfwise/shared";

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
  const photo = authorPhotoSchema.safeParse(row.photo);
  return { ...row, photo: photo.success ? photo.data : null };
}
