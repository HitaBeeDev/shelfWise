import type { BookListResponse } from "@shelfwise/shared";

import { T } from "@/i18n/client/T";

/**
 * Explains why the shop's own books answered: a filter Open Library has no data for, or
 * Open Library isn't answering.
 */
export function CatalogSourceNote({ books }: { books: BookListResponse }) {
  const { catalog } = books;
  if (catalog.source !== "shop" || catalog.reason === "live-off") return null;
  return (
    <p className="text-xs text-pretty text-ink-muted">
      <T
        k={
          catalog.reason === "shop-data" ? "catalog.source.shopData" : "catalog.source.unavailable"
        }
      />
    </p>
  );
}
