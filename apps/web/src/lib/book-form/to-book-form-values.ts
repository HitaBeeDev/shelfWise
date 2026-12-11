import { type AdminBook } from "@shelfwise/shared";

import { BookFormValues } from "./book-form.types";
import { cmInput } from "./cm-input";
import { euroInput } from "./euro-input";

export function toBookFormValues(book: AdminBook): BookFormValues {
  return {
    isbn: book.isbn,
    work: { mode: "keep", id: book.workId },
    title: book.title,
    subtitle: book.subtitle ?? "",
    description: book.description,
    authors: [...book.authors]
      .sort((a, b) => a.position - b.position)
      .map((c) => ({ authorId: c.author.id, name: c.author.name, role: c.role })),
    format: book.format,
    pages: String(book.pages),
    language: book.language,
    publishedYear: String(book.publishedYear),
    publisher: book.publisher,
    genreId: book.genre.id,
    tags: book.tags.join(", "),
    price: euroInput(book.priceCents),
    stock: String(book.stock),
    lowStockThreshold: String(book.lowStockThreshold),
    isActive: book.isActive,
    outOfPrint: book.outOfPrint,
    coverId: book.coverId,
    customCover: book.customCover,
    editionFeatures: book.editionFeatures,
    heightCm: book.dimensions ? cmInput(book.dimensions.heightMm) : "",
    widthCm: book.dimensions ? cmInput(book.dimensions.widthMm) : "",
    depthCm: book.dimensions ? cmInput(book.dimensions.depthMm) : "",
    weightGrams: book.weightGrams === null ? "" : String(book.weightGrams),
    readingAgeMin: book.readingAgeMin === null ? "" : String(book.readingAgeMin),
    editorialReviews: book.editorialReviews.map((r) => ({ ...r, url: r.url ?? "" })),
  };
}
