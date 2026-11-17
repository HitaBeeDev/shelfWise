import { type Dimensions, type EditionFeature, tableOfContentsSchema } from "@shelfwise/shared";

/** The edition-detail columns (CHECKLIST 25.1), for a Prisma `select`. */
export const editionDetailsSelect = {
  editionFeatures: true,
  heightMm: true,
  widthMm: true,
  depthMm: true,
  weightGrams: true,
  readingAgeMin: true,
  tableOfContents: true,
} as const;

interface Columns {
  editionFeatures: EditionFeature[];
  heightMm: number | null;
  widthMm: number | null;
  depthMm: number | null;
  weightGrams: number | null;
  readingAgeMin: number | null;
  tableOfContents: unknown;
}

/** Columns → the response fields. A stored table of contents that no longer fits the schema is left out, not a 500. */
export function toEditionDetails({
  heightMm,
  widthMm,
  depthMm,
  tableOfContents,
  ...rest
}: Columns) {
  const toc = tableOfContentsSchema.safeParse(tableOfContents);
  const dimensions: Dimensions =
    heightMm !== null && widthMm !== null && depthMm !== null
      ? { heightMm, widthMm, depthMm }
      : null;
  return { ...rest, dimensions, tableOfContents: toc.success ? toc.data : [] };
}

/** Input fields → columns, leaving out what the input doesn't set (a partial update). */
export function editionDetailsData(input: {
  editionFeatures?: EditionFeature[];
  dimensions?: Dimensions;
  weightGrams?: number | null;
  readingAgeMin?: number | null;
}) {
  return {
    ...(input.editionFeatures !== undefined && { editionFeatures: input.editionFeatures }),
    ...(input.dimensions !== undefined && {
      heightMm: input.dimensions?.heightMm ?? null,
      widthMm: input.dimensions?.widthMm ?? null,
      depthMm: input.dimensions?.depthMm ?? null,
    }),
    ...(input.weightGrams !== undefined && { weightGrams: input.weightGrams }),
    ...(input.readingAgeMin !== undefined && { readingAgeMin: input.readingAgeMin }),
  };
}
