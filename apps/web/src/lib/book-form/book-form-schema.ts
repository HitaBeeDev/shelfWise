import { bookInputSchema } from "@shelfwise/shared";

import { bookFormFields } from "./book-form-fields";
import { checkBookForm } from "./check-book-form";
import { toBookInput } from "./to-book-input";

export const bookFormSchema = bookFormFields
  .superRefine(checkBookForm)
  .transform(toBookInput)
  .pipe(bookInputSchema);
