"use client";

import { type ProductSummary } from "@shelfwise/shared";

/** What a book row shows; the form itself only holds ids and notes. */
export type BookInfo = Pick<ProductSummary, "id" | "title" | "authorNames" | "format" | "stock"> & {
  isActive: boolean;
};
