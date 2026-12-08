import { z } from "zod";

import { idSchema, slugSchema } from "./common";
import { productSummarySchema } from "./product";

const seriesWorkSchema = z.object({
  workId: idSchema,
  title: z.string().min(1),
  /** Active editions, in stock first. */
  books: z.array(productSummarySchema),
});

export const seriesVolumeSchema = seriesWorkSchema.extend({
  position: z.number().int().positive(),
  /** Null when the series reads in publication order. */
  readingPosition: z.number().int().positive().nullable(),
});
export type SeriesVolume = z.infer<typeof seriesVolumeSchema>;

export const seriesBoxSetSchema = seriesWorkSchema.extend({
  covers: z.array(z.number().int().positive()).min(2),
});
export type SeriesBoxSet = z.infer<typeof seriesBoxSetSchema>;

/**
 * Volumes in publication order, plus the numbers the shop doesn't carry up to the highest
 * it does. Works with no edition in the shop count as missing.
 */
export const seriesDetailSchema = z.object({
  slug: slugSchema,
  name: z.string().min(1),
  volumes: z.array(seriesVolumeSchema),
  missing: z.array(z.number().int().positive()),
  hasReadingOrder: z.boolean(),
  boxSets: z.array(seriesBoxSetSchema),
  companions: z.array(seriesWorkSchema),
});
export type SeriesDetail = z.infer<typeof seriesDetailSchema>;

/**
 * From paid orders. A box set counts as the volume numbers it holds.
 */
export const seriesOwnedSchema = z.object({
  positions: z.array(z.number().int().positive()),
  workIds: z.array(idSchema),
});
export type SeriesOwned = z.infer<typeof seriesOwnedSchema>;
