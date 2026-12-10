import type { BookInput, BookUpdateInput } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { editionDetailsData } from "../../products/book-detail/edition-details.js";
import type { bookCredits } from "./book-form-checks.js";
import { freeBookSlug } from "./catalog-slugs.js";

/** A new edition's row, with its credits and an optional custom cover. */
export async function newBookData(
  tx: Prisma.TransactionClient,
  input: BookInput,
  workId: string,
  credits: Awaited<ReturnType<typeof bookCredits>>,
): Promise<Prisma.ProductUncheckedCreateInput> {
  return {
    slug: await freeBookSlug(tx, input),
    isbn: input.isbn,
    workId,
    genreId: input.genreId,
    title: input.title,
    subtitle: input.subtitle,
    description: input.description,
    format: input.format,
    pages: input.pages,
    language: input.language,
    publishedYear: input.publishedYear,
    publisher: input.publisher,
    tags: input.tags,
    priceCents: input.priceCents,
    stock: input.stock,
    lowStockThreshold: input.lowStockThreshold,
    isActive: input.isActive,
    coverId: input.coverId,
    ...editionDetailsData(input),
    authorNames: credits.authorNames,
    authors: { create: credits.rows },
    ...(input.customCover && { images: { create: { ...input.customCover, position: 0 } } }),
  };
}

/** An edit's columns; credits and the cover are replaced, not merged. */
export function bookUpdateData(
  input: BookUpdateInput,
  workId: string | undefined,
  credits: Awaited<ReturnType<typeof bookCredits>> | undefined,
): Prisma.ProductUncheckedUpdateInput {
  const {
    work: _w,
    authors: _a,
    customCover,
    editionFeatures,
    dimensions,
    weightGrams,
    readingAgeMin,
    ...fields
  } = input;
  return {
    ...fields,
    ...editionDetailsData({ editionFeatures, dimensions, weightGrams, readingAgeMin }),
    ...(workId && { workId }),
    ...(credits && { authorNames: credits.authorNames, authors: { create: credits.rows } }),
    ...(customCover && { images: { create: { ...customCover, position: 0 } } }),
  };
}

/** Stock, threshold, re-activation and price changes can all trigger alerts or emails. */
export const affectsAlerts = (input: BookUpdateInput) =>
  input.stock !== undefined ||
  input.lowStockThreshold !== undefined ||
  input.isActive !== undefined ||
  input.priceCents !== undefined;
