import { z } from "zod";

import { cleanIsbn, isbn10To13, isValidIsbn10, isValidIsbn13 } from "../isbn";
import { idSchema, timestampSchema } from "./common";
import { productSummarySchema } from "./product";

/**
 * The reader's private reading record, separate from purchases: an order never puts a
 * book on the shelf or marks it read. Shop entries are one per title (the edition can
 * change); books from elsewhere carry their own title, author, ISBN and pages.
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

/** A calendar day with no time zone ("the day I finished it"). */
export const shelfDateSchema = z.iso.date("Use a date like 2026-03-14");

/** Stored trimmed, single-spaced and lowercase, so tags are case-insensitive. */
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

/** Stored as ISBN-13. */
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
  /** Null for a book from elsewhere. */
  book: productSummarySchema.nullable(),
  /** A withdrawn edition stays on the shelf, unlinked. */
  inShop: z.boolean(),
  title: z.string(),
  author: z.string(),
  isbn: z.string().nullable(),
  /** Progress counts against this. */
  pages: z.number().int().nullable(),
  owned: z.boolean(),
  /** Any edition of this title in a paid order. Says nothing about reading it. */
  bought: z.boolean(),
  startedOn: shelfDateSchema.nullable(),
  finishedOn: shelfDateSchema.nullable(),
  currentPage: z.number().int().nullable(),
  /** Private; not a review. */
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

/** Most recently changed first. */
export const bookshelfSchema = z.object({
  entries: z.array(shelfEntrySchema),
  tags: z.array(z.string()),
  goals: z.array(readingGoalSchema),
});
export type Bookshelf = z.infer<typeof bookshelfSchema>;

export const shelfBookSchema = z.object({
  /** Whichever edition it was saved as. */
  entry: shelfEntrySchema.nullable(),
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
 * Either `productId` or `title` + `author`. Without dates, Reading starts and Read
 * finishes today (Europe/Berlin).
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
 * `productId` switches to another edition of the same title. Title, author, ISBN and pages
 * apply to books from elsewhere only.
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
 * Parsed in the browser from our export or a Goodreads export. Rows with an ISBN the shop
 * sells become shop entries.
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
 * An import never overwrites what the reader set on an existing entry; it only fills empty
 * fields (`merged`).
 */
export const shelfImportResultSchema = z.object({
  added: z.number().int(),
  merged: z.number().int(),
  matched: z.number().int(),
  /** Over the shelf's limit. */
  skipped: z.number().int(),
});
export type ShelfImportResult = z.infer<typeof shelfImportResultSchema>;

/** `target: null` removes the goal. */
export const readingGoalInputSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  target: z.number().int().min(1).max(READING_GOAL_MAX).nullable(),
});
export type ReadingGoalInput = z.infer<typeof readingGoalInputSchema>;
