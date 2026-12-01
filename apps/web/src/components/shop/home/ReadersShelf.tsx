import type { ProductSummary } from "@shelfwise/shared";

import { Shelf } from "@/components/shop/Shelf";
import { T } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { getBooks } from "@/lib/server-api";

import { InteractiveBookshelf } from "./InteractiveBookshelf";

/** Spines on the shelf: enough to fill a wide screen, few enough to scan. */
const SPINES = 16;

/**
 * The best-rated books (with at least one rating), one edition per work, standing on the
 * interactive bookshelf. Left out when the shop has no rated books yet.
 */
export async function ReadersShelf() {
  const { items } = await getBooks({ sort: "rating", inStock: true, limit: 48 });
  const seen = new Set<string>();
  const books: ProductSummary[] = items
    .filter((b) => b.ratingCount > 0 && !seen.has(b.workId) && seen.add(b.workId))
    .slice(0, SPINES);
  if (books.length < 6) return null;

  return (
    <Shelf
      eyebrow={<T k="home.shelf.eyebrow" />}
      title={<T k="home.shelf.title" />}
      description={<T k="home.shelf.description" />}
      headingId="shelf-readers"
      href={`${routes.books()}?sort=rating`}
    >
      <InteractiveBookshelf books={books} />
    </Shelf>
  );
}
