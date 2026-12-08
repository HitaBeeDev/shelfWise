import { z } from "zod";

import { idSchema, slugSchema } from "./common";
import { productSummarySchema } from "./product";

/*
 * Personal homepage shelves. Each book carries the reason it's there as data, and the
 * website words it ("Book 3 of Throne of Glass").
 */

export const PERSONAL_SHELF_SIZE = 10;
export const RECENTLY_VIEWED_MAX = 12;
/** "Not interested" books kept in a guest's browser. */
export const DISMISSED_MAX = 50;
export const INTERESTS_MAX = 12;

/** In homepage order. */
export const personalShelfKindSchema = z.enum([
  "NEXT_IN_SERIES",
  "MORE_BY_AUTHORS",
  "SIMILAR_TO_VIEWED",
  "PICKED_FOR_YOU",
  "RECENTLY_VIEWED",
]);
export type PersonalShelfKind = z.infer<typeof personalShelfKindSchema>;

export const personalReasonSchema = z.discriminatedUnion("type", [
  /** The next book in a series the reader bought from. */
  z.object({
    type: z.literal("series"),
    series: z.string(),
    position: z.number().int().positive(),
  }),
  /** Another book by an author the reader bought. */
  z.object({
    type: z.literal("author"),
    author: z.object({ slug: slugSchema, name: z.string() }),
  }),
  /** Close to a book the reader opened recently. */
  z.object({ type: z.literal("viewed"), title: z.string() }),
  /** Close to a book the reader bought or rated 4–5 stars. */
  z.object({ type: z.literal("liked"), title: z.string() }),
  /** Popular in a genre the reader picked in Settings. */
  z.object({ type: z.literal("interest"), genre: z.string() }),
  /** The "Recently viewed" shelf. */
  z.object({ type: z.literal("recent") }),
]);
export type PersonalReason = z.infer<typeof personalReasonSchema>;

export const personalBookSchema = z.object({
  book: productSummarySchema,
  reason: personalReasonSchema,
});
export type PersonalBook = z.infer<typeof personalBookSchema>;

export const personalShelfSchema = z.object({
  kind: personalShelfKindSchema,
  books: z.array(personalBookSchema),
});
export type PersonalShelf = z.infer<typeof personalShelfSchema>;

/**
 * A work shows on one recommendation shelf at most. "Recently viewed" is history, not a
 * recommendation, so its books may repeat.
 */
export const personalShelvesSchema = z.object({ shelves: z.array(personalShelfSchema) });
export type PersonalShelves = z.infer<typeof personalShelvesSchema>;

const ID = /^[\w-]{1,64}$/;

/**
 * Malformed ids are dropped rather than failing the request: the list comes from browser
 * storage the visitor or an older version of the site may have changed.
 */
const idList = (max: number) =>
  z
    .string()
    .optional()
    .transform((value) =>
      [...new Set((value ?? "").split(",").filter((id) => ID.test(id)))].slice(0, max),
    );

/**
 * A guest's browser-stored lists; signed-in readers use the account's instead. `hidden`
 * excludes every edition of those books.
 */
export const personalShelvesQuerySchema = z.object({
  viewed: idList(RECENTLY_VIEWED_MAX),
  hidden: idList(DISMISSED_MAX),
});
export type PersonalShelvesQuery = z.infer<typeof personalShelvesQuerySchema>;

export const interestsSchema = z.object({
  genreIds: z
    .array(idSchema)
    .max(INTERESTS_MAX, `Pick at most ${INTERESTS_MAX} genres`)
    .refine((ids) => new Set(ids).size === ids.length, "Each genre once"),
});
export type Interests = z.infer<typeof interestsSchema>;

/**
 * "Remember books I look at" for signed-in readers; guests keep the same in the browser.
 */
export const recentlyViewedStateSchema = z.object({
  remembering: z.boolean(),
  productIds: z.array(idSchema).max(RECENTLY_VIEWED_MAX),
});
export type RecentlyViewedState = z.infer<typeof recentlyViewedStateSchema>;

/**
 * Turning it off deletes the list. `add` is ignored while it's off.
 */
export const updateRecentlyViewedInputSchema = z.object({
  remembering: z.boolean().optional(),
  add: z.array(idSchema).max(RECENTLY_VIEWED_MAX).default([]),
});
export type UpdateRecentlyViewedInput = z.input<typeof updateRecentlyViewedInputSchema>;

/** Any edition stands for its work. */
export const dismissInputSchema = z.object({ productId: idSchema });
export type DismissInput = z.infer<typeof dismissInputSchema>;

export const dismissalsSchema = z.object({ count: z.number().int().nonnegative() });
export type Dismissals = z.infer<typeof dismissalsSchema>;

/**
 * Consent to personalised suggestions (GDPR Art. 6 (1) (a)). Off by default.
 */
export const personalizationSchema = z.object({
  enabled: z.boolean(),
  since: z.iso.datetime({ offset: true }).nullable(),
});
export type Personalization = z.infer<typeof personalizationSchema>;

export const updatePersonalizationInputSchema = z.object({ enabled: z.boolean() });
export type UpdatePersonalizationInput = z.infer<typeof updatePersonalizationInputSchema>;
