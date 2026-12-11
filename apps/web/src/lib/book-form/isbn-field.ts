import { isbn13Schema } from "@shelfwise/shared";

import { required } from "./required";

/** Hyphens and spaces are fine ("978-3-16-148410-0"); the checksum still has to match. */
export const isbnField = required()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(isbn13Schema);
