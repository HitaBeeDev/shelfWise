import { z } from "zod";

import { slugSchema } from "./common";

/** Linked to an edition in the same language when there is one. */
export const seriesNeighbourSchema = z.object({
  position: z.number().int().positive(),
  title: z.string().min(1),
  slug: slugSchema,
});
export type SeriesNeighbour = z.infer<typeof seriesNeighbourSchema>;

/**
 * Neighbours are the volumes the shop carries, by publication order and, where it
 * differs, by reading order.
 */
export const bookSeriesSchema = z.object({
  slug: slugSchema,
  name: z.string().min(1),
  kind: z.enum(["volume", "boxSet", "companion"]),
  position: z.number().int().positive().nullable(),
  /** Null when the series reads in publication order. */
  readingPosition: z.number().int().positive().nullable(),
  covers: z.array(z.number().int().positive()),
  /** Numbered volumes in the shop. */
  volumeCount: z.number().int().nonnegative(),
  previous: seriesNeighbourSchema.nullable(),
  next: seriesNeighbourSchema.nullable(),
  /** Both null when reading order matches publication order. */
  readBefore: seriesNeighbourSchema.nullable(),
  readAfter: seriesNeighbourSchema.nullable(),
});
export type BookSeries = z.infer<typeof bookSeriesSchema>;
