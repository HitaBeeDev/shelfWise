import { z } from "zod";

import { slugSchema } from "./common";

/** A neighbouring volume, linked to one of its editions (the same language when there is one). */
export const seriesNeighbourSchema = z.object({
  position: z.number().int().positive(),
  title: z.string().min(1),
  slug: slugSchema,
});
export type SeriesNeighbour = z.infer<typeof seriesNeighbourSchema>;

/**
 * ★ The book page's series line (CHECKLIST 25.5): which series, what this work is in it
 * (a numbered volume, a box set of some volumes, or a companion book), its place in
 * reading order where that differs, and the volumes before and after it that the shop
 * carries, in publication order and (where it differs) in reading order.
 */
export const bookSeriesSchema = z.object({
  slug: slugSchema,
  name: z.string().min(1),
  kind: z.enum(["volume", "boxSet", "companion"]),
  position: z.number().int().positive().nullable(),
  /** Place in the story's order; null when the series reads in publication order. */
  readingPosition: z.number().int().positive().nullable(),
  /** A box set's volumes; [] otherwise. */
  covers: z.array(z.number().int().positive()),
  /** Numbered volumes in the shop. */
  volumeCount: z.number().int().nonnegative(),
  previous: seriesNeighbourSchema.nullable(),
  next: seriesNeighbourSchema.nullable(),
  /** In reading order; both null when it's the same as publication order. */
  readBefore: seriesNeighbourSchema.nullable(),
  readAfter: seriesNeighbourSchema.nullable(),
});
export type BookSeries = z.infer<typeof bookSeriesSchema>;
