import { type Author, type AuthorPhoto, authorPhotoSchema } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";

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
 * A stored photo that no longer fits the schema is shown as no photo rather than breaking
 * the author page.
 */
export function toAuthor(row: AuthorRow): Author {
  return { ...row, photo: readPhoto(row.photo) };
}

export function readPhoto(json: Prisma.JsonValue): AuthorPhoto | null {
  const photo = authorPhotoSchema.safeParse(json);
  return photo.success ? photo.data : null;
}
