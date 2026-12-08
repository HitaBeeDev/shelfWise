import { z } from "zod";

import { authorSchema } from "./author";
import { idSchema, slugSchema } from "./common";
import { productSummarySchema } from "./product";

/**
 * Works in reading order: the story's order where it differs, else by number.
 */
export const authorSeriesSchema = z.object({
  slug: slugSchema,
  name: z.string().min(1),
  workIds: z.array(idSchema),
});
export type AuthorSeries = z.infer<typeof authorSeriesSchema>;

/**
 * All active books in one unpaginated list, newest first. `series` has a default for
 * older APIs.
 */
export const authorDetailSchema = authorSchema.extend({
  books: z.array(productSummarySchema),
  series: z.array(authorSeriesSchema).default([]),
});
export type AuthorDetail = z.infer<typeof authorDetailSchema>;
