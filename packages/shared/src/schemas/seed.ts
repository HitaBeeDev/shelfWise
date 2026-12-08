import { z } from "zod";

import { authorPhotoSchema, authorRoleSchema } from "./author";
import {
  bookFormatSchema,
  centsSchema,
  isbn13Schema,
  languageSchema,
  slugSchema,
  yearSchema,
} from "./common";
import {
  awardsSchema,
  dimensionsSchema,
  editionFeaturesSchema,
  readingAgeMinSchema,
  readOnlineSchema,
  tableOfContentsSchema,
  weightGramsSchema,
} from "./product";

/**
 * The output of `scripts/normalize.ts`. Every catalog book must pass this; a row that
 * doesn't is rejected into the report, never patched up in the seed.
 */

const openLibraryAuthorKeySchema = z
  .string()
  .regex(/^OL\d+A$/, "Open Library author key, e.g. OL23919A");
const openLibraryWorkKeySchema = z
  .string()
  .regex(/^OL\d+W$/, "Open Library work key, e.g. OL82563W");

/**
 * docs/DATA_SOURCES.md. SHELFWISE descriptions were drafted by an LLM from the book's
 * metadata and checked by a person.
 */
export const descriptionSourceSchema = z.enum(["OPEN_LIBRARY", "SHELFWISE"]);
export type DescriptionSource = z.infer<typeof descriptionSourceSchema>;

export const bookSeedAuthorSchema = z.object({
  name: z.string().trim().min(1).max(200),
  /** Authors are deduplicated by this key. */
  openLibraryKey: openLibraryAuthorKeySchema.nullable(),
  role: authorRoleSchema,
  /** `pnpm fetch:author-photos`; null when none is reusable. */
  photo: authorPhotoSchema.nullable().default(null),
});
export type BookSeedAuthor = z.infer<typeof bookSeedAuthorSchema>;

const tagSchema = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .refine((tag) => tag === tag.toLowerCase(), "Tags are lowercase");

export const bookSeedSchema = z
  .object({
    isbn: isbn13Schema,
    work: z.object({
      title: z.string().trim().min(1).max(300),
      openLibraryKey: openLibraryWorkKeySchema.nullable(),
      firstPublishedYear: yearSchema.nullable(),
      /** `pnpm fetch:awards`. */
      awards: awardsSchema.default([]),
    }),
    title: z.string().trim().min(1).max(300),
    subtitle: z.string().trim().min(1).max(300).nullable(),
    /** Display order. At least one AUTHOR, checked below. */
    authors: z.array(bookSeedAuthorSchema).min(1, "At least one author"),
    description: z.string().trim().min(1).max(10_000),
    descriptionSource: descriptionSourceSchema,
    genre: slugSchema,
    tags: z
      .array(tagSchema)
      .min(1, "At least one subject")
      .max(30)
      .refine((tags) => new Set(tags).size === tags.length, "Tags must be unique"),
    format: bookFormatSchema,
    pages: z.number().int().positive().max(5000),
    language: languageSchema,
    publishedYear: yearSchema,
    publisher: z.string().trim().min(1).max(200),
    priceCents: centsSchema.min(1),
    stock: z.number().int().nonnegative(),
    coverId: z.number().int().positive().nullable(),
    readOnline: readOnlineSchema.default(null),
    editionFeatures: editionFeaturesSchema.default([]),
    dimensions: dimensionsSchema.default(null),
    weightGrams: weightGramsSchema.default(null),
    readingAgeMin: readingAgeMinSchema.default(null),
    tableOfContents: tableOfContentsSchema.default([]),
  })
  .refine((book) => book.authors.some((author) => author.role === "AUTHOR"), {
    message: "At least one contributor must have the AUTHOR role",
    path: ["authors"],
  });
export type BookSeed = z.infer<typeof bookSeedSchema>;
