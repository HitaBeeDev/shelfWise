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
 * One edition as the seed pipeline hands it to `prisma/seed.ts`: the output of
 * `scripts/normalize.ts`, whatever the source. Every book in the catalog must pass this
 * (CHECKLIST 8.1); a row that doesn't is rejected into the report, never patched up in
 * the seed.
 *
 * Covers are the only optional part: no `coverId` means the shop draws the generated
 * fallback cover. Slugs and ids are made by the seed, not carried here.
 */

/** Open Library keys as they appear in its data: `OL23919A`, `OL82563W`. */
const openLibraryAuthorKeySchema = z
  .string()
  .regex(/^OL\d+A$/, "Open Library author key, e.g. OL23919A");
const openLibraryWorkKeySchema = z
  .string()
  .regex(/^OL\d+W$/, "Open Library work key, e.g. OL82563W");

/**
 * Where the description came from (docs/DATA_SOURCES.md): Open Library's work
 * description, or a short original one written for Shelfwise (LLM-drafted from the
 * book's metadata, checked by a person).
 */
export const descriptionSourceSchema = z.enum(["OPEN_LIBRARY", "SHELFWISE"]);
export type DescriptionSource = z.infer<typeof descriptionSourceSchema>;

export const bookSeedAuthorSchema = z.object({
  name: z.string().trim().min(1).max(200),
  /** Null for people Open Library doesn't have; authors are deduplicated by this key. */
  openLibraryKey: openLibraryAuthorKeySchema.nullable(),
  role: authorRoleSchema,
  /** From Wikidata + Commons (`pnpm fetch:author-photos`); null when none or not reusable. */
  photo: authorPhotoSchema.nullable().default(null),
});
export type BookSeedAuthor = z.infer<typeof bookSeedAuthorSchema>;

/** Subjects, cleaned: lowercase, trimmed ("magical realism", "japan"). */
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
      /** Editions are grouped into works by this key. */
      openLibraryKey: openLibraryWorkKeySchema.nullable(),
      firstPublishedYear: yearSchema.nullable(),
      /** From Wikidata (`pnpm fetch:awards`); [] when it has none or wasn't fetched. */
      awards: awardsSchema.default([]),
    }),
    title: z.string().trim().min(1).max(300),
    subtitle: z.string().trim().min(1).max(300).nullable(),
    /** In display order; position = index. At least one AUTHOR (checked below). */
    authors: z.array(bookSeedAuthorSchema).min(1, "At least one author"),
    description: z.string().trim().min(1).max(10_000),
    descriptionSource: descriptionSourceSchema,
    /** One of the shop's genre slugs, e.g. "mystery". */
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
    /** Gross EUR cents. The price rules by format live in the pricing step. */
    priceCents: centsSchema.min(1),
    stock: z.number().int().nonnegative(),
    /** Open Library cover id; null → the generated fallback cover. */
    coverId: z.number().int().positive().nullable(),
    /** The Internet Archive copy a shopper can open, if any (`readOnlineSchema`). */
    readOnline: readOnlineSchema.default(null),
    /** Edition details (`editionFeaturesSchema` and friends), where Open Library has them. */
    editionFeatures: editionFeaturesSchema.default([]),
    dimensions: dimensionsSchema.default(null),
    weightGrams: weightGramsSchema.default(null),
    readingAgeMin: readingAgeMinSchema.default(null),
    /** The edition's table of contents, cleaned (`tableOfContentsSchema`); [] when none. */
    tableOfContents: tableOfContentsSchema.default([]),
  })
  .refine((book) => book.authors.some((author) => author.role === "AUTHOR"), {
    message: "At least one contributor must have the AUTHOR role",
    path: ["authors"],
  });
export type BookSeed = z.infer<typeof bookSeedSchema>;
