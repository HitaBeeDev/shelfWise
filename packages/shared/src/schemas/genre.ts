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
