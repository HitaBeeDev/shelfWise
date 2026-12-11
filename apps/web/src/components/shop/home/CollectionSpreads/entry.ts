import type { Collection } from "@shelfwise/shared";

import { shelfBooks } from "@/components/shop/collections/collection-labels";
import { routes } from "@/lib/routes";

import type { IndexEntry } from "../CollectionIndex/CollectionIndex.types";
import { covered } from "./covered";

/** Keeps the row to one line of whole covers. */
export const COVERS = 4;

export function entry(c: Collection): IndexEntry {
  return {
    slug: c.slug,
    kind: c.kind,
    title: c.title,
    description: c.description,
    href: routes.collection(c.slug),
    count: c.books.length,
    books: shelfBooks(c.books, 20)
      .map((b) => b.book)
      .filter(covered)
      .slice(0, COVERS),
  };
}
