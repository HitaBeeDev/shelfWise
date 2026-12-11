import { bookInputSchema } from "@shelfwise/shared";
import type { z } from "zod";

import type { BookFormFieldValues } from "./book-form.types";
import { sizesToDimensions } from "./sizes-to-dimensions";

export function toBookInput(v: BookFormFieldValues): z.input<typeof bookInputSchema> {
  return {
    isbn: v.isbn,
    work:
      v.work.mode === "new"
        ? { title: v.work.title || v.title }
        : { id: v.work.mode === "keep" ? v.work.id : v.work.id! },
    title: v.title,
    subtitle: v.subtitle || null,
    description: v.description,
    authors: v.authors.map(({ authorId, role }) => ({ authorId, role })),
    format: v.format,
    pages: v.pages,
    language: v.language,
    publishedYear: v.publishedYear,
    publisher: v.publisher,
    genreId: v.genreId,
    tags: v.tags,
    priceCents: v.price,
    stock: v.stock,
    lowStockThreshold: v.lowStockThreshold,
    isActive: v.isActive,
    outOfPrint: v.outOfPrint,
    coverId: v.coverId,
    customCover: v.customCover,
    editionFeatures: v.editionFeatures,
    dimensions: sizesToDimensions(v.heightCm, v.widthCm, v.depthCm),
    weightGrams: v.weightGrams,
    readingAgeMin: v.readingAgeMin,
    editorialReviews: v.editorialReviews.map((r) => ({ ...r, url: r.url || null })),
  };
}
