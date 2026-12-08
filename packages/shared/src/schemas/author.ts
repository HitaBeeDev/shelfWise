import { z } from "zod";

import { idSchema, slugSchema } from "./common";

export const WIKIMEDIA_IMAGE_HOSTS = ["upload.wikimedia.org", "thumb.wikimedia.org"];

/**
 * Wikimedia Commons, under a reusable licence only (CC0, public domain, CC BY, CC BY-SA).
 * The licence requires showing `credit` and linking `licenceUrl` and `sourceUrl`.
 */
export const authorPhotoSchema = z.object({
  /** About 400px wide. */
  url: z
    .url()
    .refine((url) => WIKIMEDIA_IMAGE_HOSTS.includes(new URL(url).hostname), "Commons only"),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  /** As Commons states it, plain text. */
  credit: z.string().min(1).max(200).nullable(),
  /** "CC BY-SA 4.0", "CC0", "Public domain". */
  licence: z.string().min(1).max(60),
  licenceUrl: z.url().nullable(),
  sourceUrl: z.url(),
});
export type AuthorPhoto = z.infer<typeof authorPhotoSchema>;

export const authorSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: z.string().min(1),
  openLibraryKey: z.string().nullable(),
  bio: z.string().nullable(),
  photo: authorPhotoSchema.nullable(),
});
export type Author = z.infer<typeof authorSchema>;

export const authorRefSchema = authorSchema.pick({ id: true, slug: true, name: true });
export type AuthorRef = z.infer<typeof authorRefSchema>;

export const authorRoleSchema = z.enum(["AUTHOR", "TRANSLATOR", "EDITOR"]);
export type AuthorRole = z.infer<typeof authorRoleSchema>;

export const authorCreditSchema = z.object({
  author: authorRefSchema,
  role: authorRoleSchema,
  position: z.number().int().nonnegative(),
});
export type AuthorCredit = z.infer<typeof authorCreditSchema>;
