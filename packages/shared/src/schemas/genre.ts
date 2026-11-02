import { z } from "zod";

import { idSchema, slugSchema } from "./common";

/** One level of nesting, e.g. Fiction → Mystery. */
export const genreSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: z.string().min(1),
  parentId: idSchema.nullable(),
});
export type Genre = z.infer<typeof genreSchema>;

/** Embedded in books: enough for a link and the fallback cover colour. */
export const genreRefSchema = genreSchema.pick({ id: true, slug: true, name: true });
export type GenreRef = z.infer<typeof genreRefSchema>;

const genreWithCountSchema = genreSchema.extend({
  /** Active books in this genre, including its sub-genres. */
  bookCount: z.number().int().nonnegative(),
});

/** `GET /genres`: top-level genres with their children. */
export const genreTreeSchema = z.array(
  genreWithCountSchema.extend({ children: z.array(genreWithCountSchema) }),
);
export type GenreTree = z.infer<typeof genreTreeSchema>;
