import { z } from "zod";

import { idSchema } from "./common";

/** Groups the editions (products) of one book. See DECISIONS D5. */
export const workSchema = z.object({
  id: idSchema,
  title: z.string().min(1),
  openLibraryKey: z.string().nullable(),
  firstPublishedYear: z.number().int().nullable(),
});
export type Work = z.infer<typeof workSchema>;
