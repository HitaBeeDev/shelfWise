import { type BookDetail, type ProductSummary, productSummarySchema } from "@shelfwise/shared";

/** Only what the cart needs goes to the client components, not the whole description. */
export function toProductSummary(book: BookDetail): ProductSummary {
  return productSummarySchema.parse(book);
}
