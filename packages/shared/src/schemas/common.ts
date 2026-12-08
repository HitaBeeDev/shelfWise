import { z } from "zod";

import { isValidIsbn13 } from "../isbn";

export const idSchema = z.string().min(1);

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, digits and single hyphens only");

/** EUR, integer cents, gross (DECISIONS D2). */
export const centsSchema = z.number().int().nonnegative();

export const timestampSchema = z.iso.datetime({ offset: true });

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

/**
 * Every non-2xx API response has this body. `details` carries field errors for forms.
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
 * Keys are dot paths into the request body (`"shippingAddress.postalCode"`), the same
 * paths React Hook Form uses.
 */
export const validationErrorDetailsSchema = z.object({
  fieldErrors: z.record(z.string(), z.array(z.string())),
  formErrors: z.array(z.string()).optional(),
});
export type ValidationErrorDetails = z.infer<typeof validationErrorDetailsSchema>;

/** English and German only (DECISIONS D4). */
export const languageSchema = z.enum(["en", "de"]);
export type Language = z.infer<typeof languageSchema>;

export const bookFormatSchema = z.enum(["PAPERBACK", "HARDCOVER"]);
export type BookFormat = z.infer<typeof bookFormatSchema>;

export const isbn13Schema = z
  .string()
  .regex(/^97[89]\d{10}$/, "ISBN-13 must be 13 digits starting with 978 or 979")
  .refine(isValidIsbn13, "Invalid ISBN-13 check digit");

// Query values arrive as strings; these coerce them so one schema serves server and client.

/** `z.coerce.boolean()` would turn `"false"` into true. */
export const queryBooleanSchema = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((value) => value === true || value === "true");

export const queryIntSchema = z.coerce.number().int();

// Page numbers rather than cursors, so catalog pages stay crawlable.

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

export function paginatedSchema<T extends z.ZodType>(item: T) {
  return z.object({ items: z.array(item), pageInfo: pageInfoSchema });
}
export type Paginated<T> = { items: T[]; pageInfo: PageInfo };

export const yearSchema = z.number().int().min(1450).max(2100);

/** Human-facing; never the database id. */
export const orderNumberSchema = z.string().regex(/^SW-\d{4}-\d{6}$/, "Invalid order number");
