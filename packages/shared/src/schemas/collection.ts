import { z } from "zod";

import { idSchema, slugSchema, timestampSchema } from "./common";
import { productSummarySchema } from "./product";

/*
 * Shelves staff curate for the homepage. Shown between start and end date (Berlin days,
 * inclusive; either may be open).
 */

export const COLLECTION_MAX_BOOKS = 40;
/** On the homepage; the collection page shows all of them. */
export const COLLECTION_SHELF_SIZE = 10;
export const COLLECTION_NOTE_MAX_LENGTH = 200;

export const collectionKindSchema = z.enum(["STAFF_PICKS", "BOOK_CLUB", "SEASONAL"]);
export type CollectionKind = z.infer<typeof collectionKindSchema>;

export const calendarDaySchema = z.iso.date("Use a date like 2026-12-01");

export const collectionBookSchema = z.object({
  book: productSummarySchema,
  note: z.string().nullable(),
});
export type CollectionBook = z.infer<typeof collectionBookSchema>;

export const collectionSchema = z.object({
  slug: slugSchema,
  kind: collectionKindSchema,
  title: z.string(),
  description: z.string().nullable(),
  /** In staff order; the homepage takes the first few in stock. */
  books: z.array(collectionBookSchema),
});
export type Collection = z.infer<typeof collectionSchema>;

/** Showing today, in homepage order. */
export const collectionListSchema = z.object({ items: z.array(collectionSchema) });
export type CollectionList = z.infer<typeof collectionListSchema>;

// Admin

const noteSchema = z
  .string()
  .trim()
  .max(COLLECTION_NOTE_MAX_LENGTH, `Keep it under ${COLLECTION_NOTE_MAX_LENGTH} characters`);

export const collectionInputSchema = z
  .object({
    kind: collectionKindSchema,
    title: z.string().trim().min(1, "Give it a title").max(120),
    /** Set once; kept when the title changes. */
    slug: slugSchema.max(80),
    description: z.string().trim().max(300),
    /** Empty means open-ended. */
    startsOn: z.union([calendarDaySchema, z.literal("")]),
    endsOn: z.union([calendarDaySchema, z.literal("")]),
    books: z
      .array(z.object({ productId: idSchema, note: noteSchema }))
      .max(COLLECTION_MAX_BOOKS, `At most ${COLLECTION_MAX_BOOKS} books`),
  })
  .refine((c) => !c.startsOn || !c.endsOn || c.startsOn <= c.endsOn, {
    path: ["endsOn"],
    message: "Ends before it starts",
  })
  .refine((c) => new Set(c.books.map((b) => b.productId)).size === c.books.length, {
    path: ["books"],
    message: "A book is in the list twice",
  });
export type CollectionInput = z.infer<typeof collectionInputSchema>;
export type CollectionFormValues = z.input<typeof collectionInputSchema>;

export const adminCollectionSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  kind: collectionKindSchema,
  title: z.string(),
  description: z.string().nullable(),
  startsOn: calendarDaySchema.nullable(),
  endsOn: calendarDaySchema.nullable(),
  live: z.boolean(),
  /** Including inactive books, so staff see what customers won't. */
  books: z.array(
    z.object({
      book: productSummarySchema.extend({ isActive: z.boolean() }),
      note: z.string().nullable(),
    }),
  ),
  updatedAt: timestampSchema,
});
export type AdminCollection = z.infer<typeof adminCollectionSchema>;

/** Live first, then by kind and start date. */
export const adminCollectionListSchema = z.object({
  items: z.array(
    adminCollectionSchema.omit({ books: true }).extend({ bookCount: z.number().int() }),
  ),
});
export type AdminCollectionList = z.infer<typeof adminCollectionListSchema>;
