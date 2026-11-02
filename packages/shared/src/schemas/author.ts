import { z } from "zod";

import { idSchema, slugSchema } from "./common";

export const authorSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: z.string().min(1),
  openLibraryKey: z.string().nullable(),
  bio: z.string().nullable(),
});
export type Author = z.infer<typeof authorSchema>;

export const authorRefSchema = authorSchema.pick({ id: true, slug: true, name: true });
export type AuthorRef = z.infer<typeof authorRefSchema>;

export const authorRoleSchema = z.enum(["AUTHOR", "TRANSLATOR", "EDITOR"]);
export type AuthorRole = z.infer<typeof authorRoleSchema>;

/** One author's credit on an edition, ordered by `position`. */
export const authorCreditSchema = z.object({
  author: authorRefSchema,
  role: authorRoleSchema,
  position: z.number().int().nonnegative(),
});
export type AuthorCredit = z.infer<typeof authorCreditSchema>;
