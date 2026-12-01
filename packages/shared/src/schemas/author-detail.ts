import { z } from "zod";

import { authorSchema } from "./author";
import { idSchema, slugSchema } from "./common";
import { productSummarySchema } from "./product";

/**
 * A series the author's books belong to (CHECKLIST §4.9): its works in reading order (the
 * story's order where it differs, else by number), for "books by series" on the page.
 */
export const authorSeriesSchema = z.object({
  slug: slugSchema,
  name: z.string().min(1),
  workIds: z.array(idSchema),
});
export type AuthorSeries = z.infer<typeof authorSeriesSchema>;

/**
 * `GET /authors/:slug`: the author and all their active books (one list, not paginated,
 * newest first), and the series those books are numbered volumes of. Default for older APIs.
 */
export const authorDetailSchema = authorSchema.extend({
  books: z.array(productSummarySchema),
  series: z.array(authorSeriesSchema).default([]),
});
export type AuthorDetail = z.infer<typeof authorDetailSchema>;
