import { z } from "zod";

/** Database ids are opaque strings to every consumer. */
export const idSchema = z.string().min(1);

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, digits and single hyphens only");

/** EUR, integer cents, gross (VAT included). See DECISIONS D2. */
export const centsSchema = z.number().int().nonnegative();

/** ISO 8601 timestamp as it travels over JSON. */
export const timestampSchema = z.iso.datetime({ offset: true });

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

/**
 * Every non-2xx API response has this body, so the UI handles errors in one place.
 * `details` carries field errors for forms (`{ fieldErrors: { email: ["…"] } }`).
 */
export const apiErrorSchema = z.object({
  statusCode: z.number().int(),
  error: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
  requestId: z.string(),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

/**
 * `details` of a 400 validation error. Keys are dot paths into the request body
 * (`"shippingAddress.postalCode"`), the same paths React Hook Form uses, so the web app
 * puts each message under the right field. Same shape as `z.flattenError().fieldErrors`.
 */
export const validationErrorDetailsSchema = z.object({
  fieldErrors: z.record(z.string(), z.array(z.string())),
  formErrors: z.array(z.string()).optional(),
});
export type ValidationErrorDetails = z.infer<typeof validationErrorDetailsSchema>;

/** ISO 639-1. The catalog holds English and German books only (DECISIONS D4). */
export const languageSchema = z.enum(["en", "de"]);
export type Language = z.infer<typeof languageSchema>;

export const bookFormatSchema = z.enum(["PAPERBACK", "HARDCOVER"]);
export type BookFormat = z.infer<typeof bookFormatSchema>;

/** ISBN-13 digits only, with a valid check digit. */
export const isbn13Schema = z
  .string()
  .regex(/^97[89]\d{10}$/, "ISBN-13 must be 13 digits starting with 978 or 979")
  .refine((isbn) => {
    const sum = [...isbn.slice(0, 12)].reduce(
      (acc, digit, i) => acc + Number(digit) * (i % 2 === 0 ? 1 : 3),
      0,
    );
    return (10 - (sum % 10)) % 10 === Number(isbn[12]);
  }, "Invalid ISBN-13 check digit");

/* ── Query strings ──────────────────────────────────────────────────────────
 * Query values arrive as strings. These coerce them, so the same schema parses
 * `?page=2&inStock=true` on the server and builds it on the client. */

/** `"true"` / `"false"` → boolean. (`z.coerce.boolean()` would turn `"false"` into true.) */
export const queryBooleanSchema = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((value) => value === true || value === "true");

export const queryIntSchema = z.coerce.number().int();

/* ── Pagination ─────────────────────────────────────────────────────────────
 * One shape everywhere: page numbers (crawlable catalog pages, admin tables). */

export const DEFAULT_PAGE_SIZE = 24;
export const MAX_PAGE_SIZE = 100;

export const pageQuerySchema = z.object({
  page: queryIntSchema.min(1).default(1),
  limit: queryIntSchema.min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

export const pageInfoSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1).max(MAX_PAGE_SIZE),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
export type PageInfo = z.infer<typeof pageInfoSchema>;

/** `{ items: T[], pageInfo }` for every paginated list. */
export function paginatedSchema<T extends z.ZodType>(item: T) {
  return z.object({ items: z.array(item), pageInfo: pageInfoSchema });
}
export type Paginated<T> = { items: T[]; pageInfo: PageInfo };

/** Year as it appears on books and in filters. */
export const yearSchema = z.number().int().min(1450).max(2100);

/** `SW-2026-000123`: human-friendly, never the database id. */
export const orderNumberSchema = z.string().regex(/^SW-\d{4}-\d{6}$/, "Invalid order number");
