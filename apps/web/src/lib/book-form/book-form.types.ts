import type { z } from "zod";

import type { bookFormFields } from "./book-form-fields";
import type { bookFormSchema } from "./book-form-schema";
import type { workChoiceSchema } from "./work-choice-schema";

export type WorkChoice = z.infer<typeof workChoiceSchema>;

export type BookFormValues = z.input<typeof bookFormSchema>;

export type BookFormFieldValues = z.output<typeof bookFormFields>;

export type FillableField =
  "title" | "subtitle" | "description" | "pages" | "publishedYear" | "publisher";
