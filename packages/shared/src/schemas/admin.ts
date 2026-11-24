import { z } from "zod";

import { authorRefSchema, authorRoleSchema } from "./author";
import {
  bookFormatSchema,
  centsSchema,
  emailSchema,
  idSchema,
  isbn13Schema,
  languageSchema,
  orderNumberSchema,
  pageQuerySchema,
  paginatedSchema,
  timestampSchema,
  yearSchema,
} from "./common";
import { cancelReasonSchema, orderStatusSchema, orderSummarySchema } from "./order";
import {
  dimensionsSchema,
  editionFeaturesSchema,
  editorialReviewsSchema,
  productSchema,
  productSummarySchema,
  readingAgeMinSchema,
  weightGramsSchema,
} from "./product";

/* ── Dashboard ────────────────────────────────────────────────────────────── */

const periodSchema = z.object({
  today: z.number().int().nonnegative(),
  last7Days: z.number().int().nonnegative(),
  last30Days: z.number().int().nonnegative(),
});

/** `GET /admin/kpis`. Revenue counts PAID and later orders only, gross cents. */
export const adminKpisSchema = z.object({
  revenueCents: periodSchema,
  orders: periodSchema,
  /** Average order value over the last 30 days. */
  averageOrderValueCents: centsSchema,
  lowStockCount: z.number().int().nonnegative(),
  topBooks: z.array(
    z.object({
      product: productSummarySchema,
      unitsSold: z.number().int().nonnegative(),
      revenueCents: centsSchema,
    }),
  ),
  /** Last 30 days, oldest first, one point per day (`YYYY-MM-DD`, Europe/Berlin). */
  revenueSeries: z.array(
    z.object({
      date: z.iso.date(),
      revenueCents: centsSchema,
      orders: z.number().int().nonnegative(),
    }),
  ),
});
export type AdminKpis = z.infer<typeof adminKpisSchema>;

/* ── Orders ───────────────────────────────────────────────────────────────── */

export const adminOrderListQuerySchema = pageQuerySchema.extend({
  status: orderStatusSchema.optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  /** Order number or customer email. */
  q: z.string().trim().min(1).max(100).optional(),
  /**
   * Only orders created or moved to another status after this moment. The live feed's
   * catch-up after a reconnect: whatever happened while it was offline.
   */
  updatedSince: timestampSchema.optional(),
});
export type AdminOrderListQuery = z.infer<typeof adminOrderListQuerySchema>;
export type AdminOrderListQueryInput = z.input<typeof adminOrderListQuerySchema>;

export const adminOrderListResponseSchema = paginatedSchema(orderSummarySchema);

/**
 * `PATCH /admin/orders/:id/status`. Allowed moves are checked by `canTransition()` on the
 * server; cancelling a captured order refunds it through Stripe.
 */
export const updateOrderStatusInputSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("FULFIL") }),
  z.object({
    action: z.literal("SHIP"),
    trackingNumber: z.string().trim().min(3).max(64),
    /**
     * Split shipment (CHECKLIST 25.9): only these lines go in this parcel. Left out: all
     * lines not shipped yet. The order becomes SHIPPED with its last parcel.
     */
    itemIds: z.array(idSchema).min(1).optional(),
  }),
  z.object({ action: z.literal("DELIVER") }),
  z.object({ action: z.literal("CANCEL"), reason: cancelReasonSchema }),
]);
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusInputSchema>;
export type OrderAction = UpdateOrderStatusInput["action"];

/**
 * The status an admin action moves an order in `from` to (pure): cancelling a captured
 * order refunds it (REFUNDED), an uncaptured one is CANCELLED.
 */
export function orderActionTarget(
  from: z.infer<typeof orderStatusSchema>,
  action: OrderAction,
): z.infer<typeof orderStatusSchema> {
  switch (action) {
    case "FULFIL":
      return "FULFILLED";
    case "SHIP":
      return "SHIPPED";
    case "DELIVER":
      return "DELIVERED";
    case "CANCEL":
      return from === "PENDING" || from === "AUTHORIZED" ? "CANCELLED" : "REFUNDED";
  }
}

/**
 * The status actions an admin may take on an order in `status`; anything else is a 409.
 * Cancelling a PAID or FULFILLED order refunds it (status REFUNDED, not CANCELLED). Every
 * action here leads somewhere `canTransition()` allows (order-transitions.spec.ts).
 */
export function allowedOrderActions(status: z.infer<typeof orderStatusSchema>): OrderAction[] {
  switch (status) {
    case "PENDING":
    case "AUTHORIZED":
      return ["CANCEL"];
    case "PAID":
      return ["FULFIL", "CANCEL"];
    case "FULFILLED":
      return ["SHIP", "CANCEL"];
    case "SHIPPED":
      return ["DELIVER"];
    default:
      return [];
  }
}

/* ── Books ────────────────────────────────────────────────────────────────── */

export const adminBookListQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
  active: z.enum(["true", "false", "all"]).default("all"),
});
export type AdminBookListQueryInput = z.input<typeof adminBookListQuerySchema>;

export const adminBookListResponseSchema = paginatedSchema(
  productSummarySchema.extend({
    isbn: isbn13Schema,
    isActive: z.boolean(),
    updatedAt: timestampSchema,
  }),
);

/**
 * Create (`POST /admin/books`) and update (`PATCH /admin/books/:id`, all fields optional).
 * No sale-price field, by law (Buchpreisbindung, DECISIONS D6).
 */
export const bookInputSchema = z.object({
  isbn: isbn13Schema,
  /** An existing work, or the title of a new one to create. */
  work: z.union([
    z.object({ id: idSchema }),
    z.object({ title: z.string().trim().min(1).max(300) }),
  ]),
  title: z.string().trim().min(1).max(300),
  subtitle: z.string().trim().max(300).nullable(),
  description: z.string().trim().min(1).max(10_000),
  authors: z
    .array(z.object({ authorId: idSchema, role: authorRoleSchema }))
    .min(1, "Add at least one author."),
  format: bookFormatSchema,
  pages: z.number().int().positive().max(5000),
  language: languageSchema,
  publishedYear: yearSchema,
  publisher: z.string().trim().min(1).max(200),
  genreId: idSchema,
  tags: z.array(z.string().trim().min(1).max(50)).max(30),
  priceCents: centsSchema.min(1),
  stock: z.number().int().nonnegative(),
  lowStockThreshold: z.number().int().nonnegative(),
  isActive: z.boolean(),
  coverId: z.number().int().nullable(),
  /** Optional in a request, so older clients still work. */
  outOfPrint: z.boolean().default(false),
  // Edition details (CHECKLIST 25.1); optional in a request, so older clients still work.
  editionFeatures: editionFeaturesSchema.default([]),
  dimensions: dimensionsSchema.default(null),
  weightGrams: weightGramsSchema.default(null),
  readingAgeMin: readingAgeMinSchema.default(null),
  editorialReviews: editorialReviewsSchema.default([]),
  customCover: z
    .object({
      url: z.url(),
      publicId: z.string().min(1),
      alt: z.string().trim().min(1).max(200),
    })
    .nullable(),
});
export type BookInput = z.infer<typeof bookInputSchema>;
export const bookUpdateInputSchema = bookInputSchema.partial();
export type BookUpdateInput = z.infer<typeof bookUpdateInputSchema>;

export const adminBookSchema = productSchema.extend({
  lowStockThreshold: z.number().int().nonnegative(),
  customCover: bookInputSchema.shape.customCover,
});
export type AdminBook = z.infer<typeof adminBookSchema>;

/** `GET /admin/isbn/:isbn`: Open Library lookup to pre-fill the form. Unknown fields absent. */
export const isbnLookupResponseSchema = bookInputSchema
  .pick({
    title: true,
    subtitle: true,
    pages: true,
    publishedYear: true,
    publisher: true,
    coverId: true,
  })
  .partial()
  .extend({
    authorNames: z.array(z.string()),
    description: z.string().optional(),
  });
export type IsbnLookupResponse = z.infer<typeof isbnLookupResponseSchema>;

export const authorInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  bio: z.string().trim().max(5000).nullable(),
});
export type AuthorInput = z.infer<typeof authorInputSchema>;
export const authorUpdateInputSchema = authorInputSchema.partial();

export const workInputSchema = z.object({
  title: z.string().trim().min(1).max(300),
  firstPublishedYear: yearSchema.nullable(),
});
export type WorkInput = z.infer<typeof workInputSchema>;

/* ── Inventory ────────────────────────────────────────────────────────────── */

export const inventoryQuerySchema = pageQuerySchema.extend({
  lowStockOnly: z.enum(["true", "false"]).default("false"),
});

export const inventoryRowSchema = productSummarySchema.extend({
  isbn: isbn13Schema,
  lowStockThreshold: z.number().int().nonnegative(),
  /** Reserved by AUTHORIZED orders that aren't captured yet. */
  reserved: z.number().int().nonnegative(),
});
export type InventoryRow = z.infer<typeof inventoryRowSchema>;
export const inventoryResponseSchema = paginatedSchema(inventoryRowSchema);

/** `PATCH /admin/inventory/:productId`. `add` restocks; `set` corrects a count. */
export const updateStockInputSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("add"), quantity: z.number().int().positive().max(10_000) }),
  z.object({ mode: z.literal("set"), stock: z.number().int().nonnegative().max(100_000) }),
  z.object({ mode: z.literal("threshold"), lowStockThreshold: z.number().int().nonnegative() }),
]);
export type UpdateStockInput = z.infer<typeof updateStockInputSchema>;

/* ── Customers ────────────────────────────────────────────────────────────── */

export const customerListQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
});

export const customerRowSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: emailSchema,
  orderCount: z.number().int().nonnegative(),
  lifetimeValueCents: centsSchema,
  lastOrderNumber: orderNumberSchema.nullable(),
  createdAt: timestampSchema,
});
export type CustomerRow = z.infer<typeof customerRowSchema>;
export const customerListResponseSchema = paginatedSchema(customerRowSchema);

/* ── Search insights ──────────────────────────────────────────────────────── */

export const searchInsightsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).default(30),
});

export const searchInsightsSchema = z.object({
  totalSearches: z.number().int().nonnegative(),
  /** Searches with at least one result click / all searches. */
  clickThroughRate: z.number().min(0).max(1),
  zeroResultRate: z.number().min(0).max(1),
  p95LatencyMs: z.number().nonnegative(),
  topQueries: z.array(
    z.object({ query: z.string(), count: z.number().int(), clickThroughRate: z.number() }),
  ),
  zeroResultQueries: z.array(z.object({ query: z.string(), count: z.number().int() })),
});
export type SearchInsights = z.infer<typeof searchInsightsSchema>;

/* ── Uploads ──────────────────────────────────────────────────────────────── */

/**
 * `POST /admin/uploads/sign`: a signed Cloudinary upload. The browser posts the file
 * straight to `uploadUrl`; the API never handles file bytes.
 */
export const uploadSignatureSchema = z.object({
  uploadUrl: z.url(),
  apiKey: z.string(),
  timestamp: z.number().int(),
  signature: z.string(),
  folder: z.string(),
  allowedFormats: z.array(z.string()),
  maxFileSizeBytes: z.number().int().positive(),
});
export type UploadSignature = z.infer<typeof uploadSignatureSchema>;

/* ── Authors (picker in the book form) ────────────────────────────────────── */

export const authorSearchQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
});
export const authorSearchResponseSchema = z.object({ items: z.array(authorRefSchema) });
export type AuthorSearchResponse = z.infer<typeof authorSearchResponseSchema>;
