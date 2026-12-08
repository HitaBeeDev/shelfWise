import { z } from "zod";

import { idSchema, slugSchema } from "./common";

/** One level of nesting only. */
export const genreSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: z.string().min(1),
  parentId: idSchema.nullable(),
});
export type Genre = z.infer<typeof genreSchema>;

export const genreRefSchema = genreSchema.pick({ id: true, slug: true, name: true });
export type GenreRef = z.infer<typeof genreRefSchema>;

const genreWithCountSchema = genreSchema.extend({
  /** Includes sub-genres. */
  bookCount: z.number().int().nonnegative(),
});

export const genreTreeSchema = z.array(
  genreWithCountSchema.extend({ children: z.array(genreWithCountSchema) }),
);
export type GenreTree = z.infer<typeof genreTreeSchema>;
