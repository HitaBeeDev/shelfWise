import { z } from "zod";

import { pickIsbn13 } from "../isbn";
import {
  bookFormatSchema,
  emailSchema,
  idSchema,
  isbn13Schema,
  pageQuerySchema,
  paginatedSchema,
  slugSchema,
  timestampSchema,
} from "./common";

/*
 * ★ Special orders (CHECKLIST 25.1): a signed-in customer asks for a book that isn't in
 * the catalog; staff source it and answer. Any book in print can usually be ordered from
 * the wholesaler (Barsortiment) within a few working days.
 */

export const SPECIAL_ORDER_NOTE_MAX_LENGTH = 500;
/** Open requests one account may have at a time; enough for a reader, not for spam. */
export const SPECIAL_ORDER_OPEN_LIMIT = 10;

/**
 * - OPEN: sent, staff are looking for it
 * - AVAILABLE: staff added it to the shop; the request links to the book
 * - UNAVAILABLE: staff couldn't get it (the staff note says why)
 */
export const specialOrderStatusSchema = z.enum(["OPEN", "AVAILABLE", "UNAVAILABLE"]);
export type SpecialOrderStatus = z.infer<typeof specialOrderStatusSchema>;

/** Free text: line breaks fine, other control characters not. */
const noteSchema = z
  .string()
  .max(SPECIAL_ORDER_NOTE_MAX_LENGTH, `Keep it under ${SPECIAL_ORDER_NOTE_MAX_LENGTH} characters`)
  // eslint-disable-next-line no-control-regex -- matching them is the point
  .regex(/^[^\u0000-\u0009\u000B-\u001F\u007F]*$/, "Remove the special characters");

/** ISBN-10 or -13 as people type them (hyphens, spaces); empty = not known. */
const isbnInputSchema = z
  .string()
  .trim()
  .max(20, "That's too long for an ISBN")
  .refine((v) => v === "" || pickIsbn13([v]) !== null, "That isn't a valid ISBN-10 or ISBN-13");

/** The stored ISBN-13 for what the customer typed, or null. */
export const normalizeSpecialOrderIsbn = (raw: string): string | null =>
  raw.trim() === "" ? null : pickIsbn13([raw]);

/** `POST /special-orders`. Strings, so the form sends what it has; the server tidies up. */
export const specialOrderInputSchema = z.object({
  title: z.string().trim().min(1, "Tell us the title").max(300),
  /** Empty: not known. */
  author: z.string().trim().max(200),
  isbn: isbnInputSchema,
  /** ANY: either format is fine. */
  format: z.enum(["ANY", ...bookFormatSchema.options]),
  note: noteSchema,
});
export type SpecialOrderInput = z.infer<typeof specialOrderInputSchema>;

/** The stored form of a free-text field: trimmed, and null when nothing is left. */
export const normalizeSpecialOrderText = (text: string | null | undefined): string | null =>
  text?.trim() || null;

export const specialOrderSchema = z.object({
  id: idSchema,
  title: z.string(),
  author: z.string().nullable(),
  isbn: isbn13Schema.nullable(),
  /** Null: either format. */
  format: bookFormatSchema.nullable(),
  note: z.string().nullable(),
  status: specialOrderStatusSchema,
  /** Staff's answer, shown to the customer. */
  staffNote: z.string().nullable(),
  /** With AVAILABLE: the book in the shop. */
  book: z.object({ slug: slugSchema, title: z.string() }).nullable(),
  createdAt: timestampSchema,
  /** When staff last answered; null while untouched. */
  answeredAt: timestampSchema.nullable(),
});
export type SpecialOrder = z.infer<typeof specialOrderSchema>;

/** `GET /special-orders`: the customer's own requests, newest first. */
export const specialOrderListSchema = z.object({ items: z.array(specialOrderSchema) });
export type SpecialOrderList = z.infer<typeof specialOrderListSchema>;

/* ── Admin ────────────────────────────────────────────────────────────────── */

export const adminSpecialOrderListQuerySchema = pageQuerySchema.extend({
  status: specialOrderStatusSchema.optional(),
});
export type AdminSpecialOrderListQueryInput = z.input<typeof adminSpecialOrderListQuerySchema>;

export const adminSpecialOrderSchema = specialOrderSchema.extend({
  customer: z.object({ id: idSchema, name: z.string(), email: emailSchema }),
});
export type AdminSpecialOrder = z.infer<typeof adminSpecialOrderSchema>;
export const adminSpecialOrderListResponseSchema = paginatedSchema(adminSpecialOrderSchema);

/**
 * `PATCH /admin/special-orders/:id`. AVAILABLE names the catalog book by ISBN-13 (add it
 * first, e.g. with the ISBN lookup); UNAVAILABLE needs a reason for the customer; OPEN
 * takes an answer back. AVAILABLE and UNAVAILABLE email the customer.
 */
export const updateSpecialOrderInputSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("AVAILABLE"), isbn: isbn13Schema, staffNote: noteSchema }),
  z.object({
    status: z.literal("UNAVAILABLE"),
    staffNote: noteSchema.refine((v) => v.trim() !== "", "Tell the customer why"),
  }),
  z.object({ status: z.literal("OPEN") }),
]);
export type UpdateSpecialOrderInput = z.infer<typeof updateSpecialOrderInputSchema>;
