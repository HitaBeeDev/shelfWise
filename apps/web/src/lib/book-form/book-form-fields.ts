import {
  authorRoleSchema,
  bookFormatSchema,
  bookInputSchema,
  editionFeatureSchema,
  idSchema,
  languageSchema,
} from "@shelfwise/shared";
import { z } from "zod";

import { editorialReviewsField } from "./editorial-reviews-field";
import { isbnField } from "./isbn-field";
import { optionalWholeNumber } from "./optional-whole-number";
import { parseTags } from "./parse-tags";
import { priceField } from "./price-field";
import { required } from "./required";
import { wholeNumber } from "./whole-number";
import { workChoiceSchema } from "./work-choice-schema";

export const bookFormFields = z.object({
  isbn: isbnField,
  work: workChoiceSchema,
  title: required().pipe(bookInputSchema.shape.title),
  subtitle: z.string().trim().max(300),
  description: required().pipe(bookInputSchema.shape.description),
  authors: z
    .array(
      z.object({
        authorId: idSchema,
        /** Display only; the API takes ids. */
        name: z.string(),
        role: authorRoleSchema,
      }),
    )
    .min(1, "Add at least one author."),
  format: bookFormatSchema,
  pages: wholeNumber(1, 5000),
  language: languageSchema,
  publishedYear: wholeNumber(1450, 2100),
  publisher: required().pipe(bookInputSchema.shape.publisher),
  genreId: required("Choose a genre."),
  tags: z
    .string()
    .transform(parseTags)
    .pipe(z.array(z.string().max(50, "Keep each subject under 50 characters.")).max(30)),
  price: priceField,
  stock: wholeNumber(0, 100_000),
  lowStockThreshold: wholeNumber(0, 100_000),
  isActive: z.boolean(),
  outOfPrint: z.boolean(),
  /** Open Library cover id: kept as is (a custom cover wins over it in the shop). */
  coverId: z.number().int().nullable(),
  customCover: bookInputSchema.shape.customCover,
  // Edition details, all optional.
  editionFeatures: z.array(editionFeatureSchema),
  heightCm: z.string(),
  widthCm: z.string(),
  depthCm: z.string(),
  weightGrams: optionalWholeNumber(10, 10_000),
  readingAgeMin: optionalWholeNumber(0, 18),
  /** Review quotes; the link may stay empty. */
  editorialReviews: editorialReviewsField,
});
