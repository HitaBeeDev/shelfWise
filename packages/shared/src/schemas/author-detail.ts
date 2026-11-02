import { z } from "zod";

import { authorSchema } from "./author";
import { productSummarySchema } from "./product";

/** `GET /authors/:slug`: the author and all their active books (one list, not paginated). */
export const authorDetailSchema = authorSchema.extend({
  books: z.array(productSummarySchema),
});
export type AuthorDetail = z.infer<typeof authorDetailSchema>;
