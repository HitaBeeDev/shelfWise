import { z } from "zod";

import { idSchema, slugSchema, timestampSchema } from "./common";
import { productSummarySchema } from "./product";

/*
 * ★ Curated collections (CHECKLIST 25.2): shelves staff fill by hand for the homepage:
 * staff picks, book club picks, seasonal shelves. A collection shows from its start date
 * to its end date (Berlin calendar days, both inclusive; either may be open).
 */

export const COLLECTION_MAX_BOOKS = 40;
/** Books a homepage shelf shows; the collection page shows them all. */
export const COLLECTION_SHELF_SIZE = 10;
export const COLLECTION_NOTE_MAX_LENGTH = 200;

/** Where the homepage puts the shelf, and its small label. */
export const collectionKindSchema = z.enum(["STAFF_PICKS", "BOOK_CLUB", "SEASONAL"]);
export type CollectionKind = z.infer<typeof collectionKindSchema>;

/** A calendar day, `2026-12-01`. */
export const calendarDaySchema = z.iso.date("Use a date like 2026-12-01");

export const collectionBookSchema = z.object({
  book: productSummarySchema,
  /** Staff's one line on why, shown on the collection page. */
  note: z.string().nullable(),
});
export type CollectionBook = z.infer<typeof collectionBookSchema>;

export const collectionSchema = z.object({
  slug: slugSchema,
  kind: collectionKindSchema,
  title: z.string(),
  description: z.string().nullable(),
  /** Active books in the staff's order (the homepage takes the first few in stock). */
  books: z.array(collectionBookSchema),
});
export type Collection = z.infer<typeof collectionSchema>;

/** `GET /collections`: the collections showing today, homepage order. */
export const collectionListSchema = z.object({ items: z.array(collectionSchema) });
export type CollectionList = z.infer<typeof collectionListSchema>;

/* ── Admin ────────────────────────────────────────────────────────────────── */

const noteSchema = z
  .string()
  .trim()
  .max(COLLECTION_NOTE_MAX_LENGTH, `Keep it under ${COLLECTION_NOTE_MAX_LENGTH} characters`);

/** `POST /admin/collections`, `PATCH /admin/collections/:id` (the whole collection). */
export const collectionInputSchema = z
  .object({
    kind: collectionKindSchema,
    title: z.string().trim().min(1, "Give it a title").max(120),
    /** The page's address; set once, kept when the title changes. */
    slug: slugSchema.max(80),
    description: z.string().trim().max(300),
    /** Empty: no limit on that side. */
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
  /** Showing on the homepage today. */
  live: z.boolean(),
  /** Every book, active or not, so staff see what customers won't. */
  books: z.array(
    z.object({
      book: productSummarySchema.extend({ isActive: z.boolean() }),
      note: z.string().nullable(),
    }),
  ),
  updatedAt: timestampSchema,
});
export type AdminCollection = z.infer<typeof adminCollectionSchema>;

/** `GET /admin/collections`: all of them, live first, then by kind and start date. */
export const adminCollectionListSchema = z.object({
  items: z.array(
    adminCollectionSchema.omit({ books: true }).extend({ bookCount: z.number().int() }),
  ),
});
export type AdminCollectionList = z.infer<typeof adminCollectionListSchema>;
