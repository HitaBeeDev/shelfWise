import { z } from "zod";

import { idSchema, slugSchema } from "./common";
import { productSummarySchema } from "./product";

const seriesWorkSchema = z.object({
  workId: idSchema,
  title: z.string().min(1),
  /** Its editions in the shop (active), in stock first. */
  books: z.array(productSummarySchema),
});

/** A numbered volume the shop carries. */
export const seriesVolumeSchema = seriesWorkSchema.extend({
  position: z.number().int().positive(),
  /** Its place in the story's order; null when the series reads in publication order. */
  readingPosition: z.number().int().positive().nullable(),
});
export type SeriesVolume = z.infer<typeof seriesVolumeSchema>;

/** Several volumes in one product ("3 Bände im Schuber"). */
export const seriesBoxSetSchema = seriesWorkSchema.extend({
  covers: z.array(z.number().int().positive()).min(2),
});
export type SeriesBoxSet = z.infer<typeof seriesBoxSetSchema>;

/**
 * ★ `GET /series/:slug` (CHECKLIST 25.5): every volume the shop carries with its number,
 * in publication order, the numbers it doesn't carry (up to the highest it does), and the
 * box sets and companion books. Works with no edition in the shop count as missing.
 */
export const seriesDetailSchema = z.object({
  slug: slugSchema,
  name: z.string().min(1),
  volumes: z.array(seriesVolumeSchema),
  missing: z.array(z.number().int().positive()),
  /** True when the story's order differs from publication order (a toggle on the page). */
  hasReadingOrder: z.boolean(),
  boxSets: z.array(seriesBoxSetSchema),
  companions: z.array(seriesWorkSchema),
});
export type SeriesDetail = z.infer<typeof seriesDetailSchema>;

/**
 * `GET /series/:slug/owned`: what the reader bought from this series (paid orders):
 * volume numbers (a box set counts as the numbers it holds) and the works.
 */
export const seriesOwnedSchema = z.object({
  positions: z.array(z.number().int().positive()),
  workIds: z.array(idSchema),
});
export type SeriesOwned = z.infer<typeof seriesOwnedSchema>;
