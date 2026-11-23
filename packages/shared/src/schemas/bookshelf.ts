import { z } from "zod";

import { cleanIsbn, isbn10To13, isValidIsbn10, isValidIsbn13 } from "../isbn";
import { idSchema, timestampSchema } from "./common";
import { productSummarySchema } from "./product";

/**
 * ★ Bookshelf (CHECKLIST 25.6): the reader's own record of what they read, separate from
 * what they bought (buying is not reading: an order never puts a book on the shelf or
 * marks it read). Private to the account.
 *
 * An entry is a book from the shop (one per title: the edition they have can change) or
 * a book from elsewhere (title, author, optional ISBN and pages). Each has a status (or
 * none, e.g. a book they just own), dates, progress, a private rating and notes, tags
 * (the custom shelves), and "I own a copy". Reading goals are per calendar year.
 */
export const SHELF_STATUSES = ["WANT_TO_READ", "READING", "READ"] as const;
export const shelfStatusSchema = z.enum(SHELF_STATUSES);
export type ShelfStatus = z.infer<typeof shelfStatusSchema>;
export const SHELF_STATUS_LABEL: Record<ShelfStatus, string> = {
  WANT_TO_READ: "Want to read",
  READING: "Reading",
  READ: "Read",
};

export const SHELF_MAX = 2000;
export const SHELF_NOTES_MAX = 2000;
export const SHELF_TITLE_MAX = 200;
export const SHELF_AUTHOR_MAX = 120;
export const SHELF_TAG_MAX = 30;
export const SHELF_TAGS_PER_BOOK = 10;
export const SHELF_PAGES_MAX = 20_000;
export const READING_GOAL_MAX = 1000;
export const SHELF_IMPORT_MAX = SHELF_MAX;

/** A calendar day, `YYYY-MM-DD` (no time zone: "the day I finished it"). */
export const shelfDateSchema = z.iso.date("Use a date like 2026-03-14");

/** Tags are case-insensitive: stored trimmed, single-spaced, lowercase. */
export const shelfTagSchema = z
  .string()
  .transform((s) => s.trim().replace(/\s+/g, " ").toLowerCase())
  .pipe(
    z
      .string()
      .min(1, "A tag can't be empty")
      .max(SHELF_TAG_MAX, `Keep tags under ${SHELF_TAG_MAX} characters`),
  );
export const shelfTagsSchema = z
  .array(shelfTagSchema)
  .transform((tags) => [...new Set(tags)])
  .pipe(z.array(z.string()).max(SHELF_TAGS_PER_BOOK, `At most ${SHELF_TAGS_PER_BOOK} tags a book`));

/** ISBN-10 or -13, hyphens and spaces allowed; stored as ISBN-13. */
export const shelfIsbnSchema = z
  .string()
  .transform(cleanIsbn)
  .refine((s) => isValidIsbn13(s) || isValidIsbn10(s), "Not a valid ISBN")
  .transform((s) => (s.length === 10 ? isbn10To13(s) : s));

const titleSchema = z
  .string()
  .trim()
  .min(1, "Enter the title")
  .max(SHELF_TITLE_MAX, `Keep it under ${SHELF_TITLE_MAX} characters`);
const authorSchema = z
  .string()
  .trim()
  .min(1, "Enter the author")
  .max(SHELF_AUTHOR_MAX, `Keep it under ${SHELF_AUTHOR_MAX} characters`);
const notesSchema = z
  .string()
  .trim()
  .max(SHELF_NOTES_MAX, `Keep notes under ${SHELF_NOTES_MAX} characters`);
const ratingSchema = z.number().int().min(1).max(5);
const pagesSchema = z.number().int().min(1).max(SHELF_PAGES_MAX);
const pageSchema = z.number().int().min(0).max(SHELF_PAGES_MAX);

export const shelfEntrySchema = z.object({
  id: idSchema,
  status: shelfStatusSchema.nullable(),
  /** From the shop: the edition (as it is now); null for a book from elsewhere. */
  book: productSummarySchema.nullable(),
  /** The shop still sells that edition (a withdrawn one stays on the shelf, unlinked). */
  inShop: z.boolean(),
  title: z.string(),
  author: z.string(),
  isbn: z.string().nullable(),
  /** The edition's pages (shop) or what the reader entered; progress counts against it. */
  pages: z.number().int().nullable(),
  /** "I own a copy" (bought elsewhere, a gift, from the library sale …). */
  owned: z.boolean(),
  /** Some edition of this title was bought in this shop (paid orders). Not "read". */
  bought: z.boolean(),
  startedOn: shelfDateSchema.nullable(),
  finishedOn: shelfDateSchema.nullable(),
  /** Pages read so far (Reading). */
  currentPage: z.number().int().nullable(),
  /** Private: not a review, nobody else sees it. */
  rating: ratingSchema.nullable(),
  notes: z.string().nullable(),
  tags: z.array(z.string()),
  addedAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type ShelfEntry = z.infer<typeof shelfEntrySchema>;

export const readingGoalSchema = z.object({
  year: z.number().int(),
  target: z.number().int().min(1),
});
export type ReadingGoal = z.infer<typeof readingGoalSchema>;

/** `GET /account/bookshelf`: everything, most recently changed first. */
export const bookshelfSchema = z.object({
  entries: z.array(shelfEntrySchema),
  /** Every tag in use, A–Z. */
  tags: z.array(z.string()),
  /** Newest year first. */
  goals: z.array(readingGoalSchema),
});
export type Bookshelf = z.infer<typeof bookshelfSchema>;

/** `GET /account/bookshelf/book/:productId`: the book page's shelf box and "you own this". */
export const shelfBookSchema = z.object({
  /** The entry for this title, whichever edition it was saved as. */
  entry: shelfEntrySchema.nullable(),
  /** Paid orders with any edition of this title, newest first. */
  purchases: z.array(
    z.object({
      orderNumber: z.string(),
      orderedAt: timestampSchema,
      productId: idSchema,
      format: z.string(),
    }),
  ),
});
export type ShelfBook = z.infer<typeof shelfBookSchema>;

const progressFields = {
  status: shelfStatusSchema.nullable().optional(),
  owned: z.boolean().optional(),
  startedOn: shelfDateSchema.nullable().optional(),
  finishedOn: shelfDateSchema.nullable().optional(),
  currentPage: pageSchema.nullable().optional(),
  rating: ratingSchema.nullable().optional(),
  notes: notesSchema.optional(),
  tags: shelfTagsSchema.optional(),
};

const datesInOrder = (v: { startedOn?: string | null; finishedOn?: string | null }) =>
  !v.startedOn || !v.finishedOn || v.startedOn <= v.finishedOn;
const DATES_ORDER = { message: "Finished before it was started?", path: ["finishedOn"] };

/**
 * `POST /account/bookshelf`: a shop edition (`productId`) or a book from elsewhere
 * (`title` + `author`). Reading sets today as started and Read as finished when no date
 * is given (the API's "today", Europe/Berlin).
 */
export const shelfAddInputSchema = z
  .object({
    productId: idSchema.optional(),
    title: titleSchema.optional(),
    author: authorSchema.optional(),
    isbn: shelfIsbnSchema.nullable().optional(),
    pages: pagesSchema.nullable().optional(),
    ...progressFields,
  })
  .refine((v) => (v.productId ? !v.title && !v.author : v.title && v.author), {
    message: "Either a book from the shop or a title and author",
  })
  .refine(datesInOrder, DATES_ORDER);
export type ShelfAddInput = z.infer<typeof shelfAddInputSchema>;

/**
 * `PATCH /account/bookshelf/:id`. `productId`: another edition of the same title (shop
 * entries). Title, author, ISBN and pages: books from elsewhere only. "" notes = none.
 */
export const shelfUpdateInputSchema = z
  .object({
    productId: idSchema.optional(),
    title: titleSchema.optional(),
    author: authorSchema.optional(),
    isbn: shelfIsbnSchema.nullable().optional(),
    pages: pagesSchema.nullable().optional(),
    ...progressFields,
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Nothing to change")
  .refine(datesInOrder, DATES_ORDER);
export type ShelfUpdateInput = z.infer<typeof shelfUpdateInputSchema>;

/**
 * One row of an import (CHECKLIST 25.6), already read from the file by the website (our
 * export or a Goodreads export). A row with an ISBN the shop sells becomes a shop entry,
 * anything else a book from elsewhere.
 */
export const shelfImportRowSchema = z
  .object({
    title: titleSchema,
    author: authorSchema,
    isbn: shelfIsbnSchema.nullable(),
    pages: pagesSchema.nullable(),
    status: shelfStatusSchema.nullable(),
    owned: z.boolean(),
    startedOn: shelfDateSchema.nullable(),
    finishedOn: shelfDateSchema.nullable(),
    rating: ratingSchema.nullable(),
    notes: notesSchema.nullable(),
    tags: shelfTagsSchema,
  })
  .refine(datesInOrder, DATES_ORDER);
export type ShelfImportRow = z.infer<typeof shelfImportRowSchema>;

export const shelfImportInputSchema = z.object({
  rows: z
    .array(shelfImportRowSchema)
    .min(1, "Nothing to import")
    .max(SHELF_IMPORT_MAX, `At most ${SHELF_IMPORT_MAX} books at once`),
});
export type ShelfImportInput = z.infer<typeof shelfImportInputSchema>;

/**
 * What an import did. A book already on the shelf keeps what the reader set there; the
 * import only fills its empty fields (`merged`). `matched`: rows found in the shop.
 */
export const shelfImportResultSchema = z.object({
  added: z.number().int(),
  merged: z.number().int(),
  matched: z.number().int(),
  /** Over the shelf's limit: not imported. */
  skipped: z.number().int(),
});
export type ShelfImportResult = z.infer<typeof shelfImportResultSchema>;

/** `POST /account/bookshelf/goals`: set a year's goal; `target: null` removes it. */
export const readingGoalInputSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  target: z.number().int().min(1).max(READING_GOAL_MAX).nullable(),
});
export type ReadingGoalInput = z.infer<typeof readingGoalInputSchema>;
