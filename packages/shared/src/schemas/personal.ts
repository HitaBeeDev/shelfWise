import { z } from "zod";

import { idSchema, slugSchema } from "./common";
import { productSummarySchema } from "./product";

/*
 * ★ Personal sections on the homepage (CHECKLIST 25.2): shelves picked for one reader
 * from what they bought, how they rated it, the genres they chose in Settings and the
 * books they opened recently. Every book carries the reason it is there, as data: the
 * website words it ("Book 3 of Throne of Glass").
 */

/** Books a personal shelf shows. */
export const PERSONAL_SHELF_SIZE = 10;
/** Recently opened books the browser keeps and sends, newest first. */
export const RECENTLY_VIEWED_MAX = 12;
/** "Not interested" books a guest's browser keeps and sends (newest first). */
export const DISMISSED_MAX = 50;
/** Genres a reader can pick as interests. */
export const INTERESTS_MAX = 12;

/** The shelves, in the order the homepage shows them. */
export const personalShelfKindSchema = z.enum([
  "NEXT_IN_SERIES",
  "MORE_BY_AUTHORS",
  "SIMILAR_TO_VIEWED",
  "PICKED_FOR_YOU",
  "RECENTLY_VIEWED",
]);
export type PersonalShelfKind = z.infer<typeof personalShelfKindSchema>;

/** Why a book is on a personal shelf. */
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
  /** The reader opened it themselves (the "Recently viewed" shelf). */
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
 * Only shelves with books; a work shows on one recommendation shelf at most. "Recently
 * viewed" is history, not a recommendation: its books may also appear above.
 */
export const personalShelvesSchema = z.object({ shelves: z.array(personalShelfSchema) });
export type PersonalShelves = z.infer<typeof personalShelvesSchema>;

/** An id as the shop hands them out: letters, digits, `-` and `_`. */
const ID = /^[\w-]{1,64}$/;

/**
 * `?viewed=<id>,<id>`: the books this browser opened, newest first. Malformed ids are
 * dropped rather than failing the request: the list comes from storage the visitor (or
 * an old version of the site) may have changed. Unknown ids simply match no book.
 */
const idList = (max: number) =>
  z
    .string()
    .optional()
    .transform((value) =>
      [...new Set((value ?? "").split(",").filter((id) => ID.test(id)))].slice(0, max),
    );

/**
 * `?viewed=<id>,<id>&hidden=<id>,<id>`: a guest's browser lists (signed in, the account's
 * count instead). `hidden`: books marked "Not interested", left off with every edition.
 */
export const personalShelvesQuerySchema = z.object({
  viewed: idList(RECENTLY_VIEWED_MAX),
  hidden: idList(DISMISSED_MAX),
});
export type PersonalShelvesQuery = z.infer<typeof personalShelvesQuerySchema>;

/** The genres a reader picked in Settings → Your interests. */
export const interestsSchema = z.object({
  genreIds: z
    .array(idSchema)
    .max(INTERESTS_MAX, `Pick at most ${INTERESTS_MAX} genres`)
    .refine((ids) => new Set(ids).size === ids.length, "Each genre once"),
});
export type Interests = z.infer<typeof interestsSchema>;

/**
 * A signed-in reader's "Remember books I look at" (CHECKLIST 25.2): the account's switch
 * and the books it remembered, newest first. Guests keep the same in their browser.
 */
export const recentlyViewedStateSchema = z.object({
  remembering: z.boolean(),
  productIds: z.array(idSchema).max(RECENTLY_VIEWED_MAX),
});
export type RecentlyViewedState = z.infer<typeof recentlyViewedStateSchema>;

/**
 * Switch on or off (off deletes the list), and/or put books at the front: one just
 * opened, or this browser's list when the switch is turned on (newest first). `add` is
 * ignored while the switch is off.
 */
export const updateRecentlyViewedInputSchema = z.object({
  remembering: z.boolean().optional(),
  add: z.array(idSchema).max(RECENTLY_VIEWED_MAX).default([]),
});
export type UpdateRecentlyViewedInput = z.input<typeof updateRecentlyViewedInputSchema>;

/** "Not interested" on a suggestion: the book (any edition stands for its work). */
export const dismissInputSchema = z.object({ productId: idSchema });
export type DismissInput = z.infer<typeof dismissInputSchema>;

/** How many books the reader marked "Not interested" (Settings → Show them again). */
export const dismissalsSchema = z.object({ count: z.number().int().nonnegative() });
export type Dismissals = z.infer<typeof dismissalsSchema>;

/**
 * ★ Consent to personalised suggestions (CHECKLIST 25.2, GDPR Art. 6 (1) (a)). Off by
 * default; off means the homepage's generic sections only. `since`: when it was given.
 */
export const personalizationSchema = z.object({
  enabled: z.boolean(),
  since: z.iso.datetime({ offset: true }).nullable(),
});
export type Personalization = z.infer<typeof personalizationSchema>;

export const updatePersonalizationInputSchema = z.object({ enabled: z.boolean() });
export type UpdatePersonalizationInput = z.infer<typeof updatePersonalizationInputSchema>;
