import type { Collection } from "@shelfwise/shared";

import { getCollections } from "@/lib/server-api/get-collections";

import { covered } from "./covered";

export async function loadCollections(): Promise<Collection[]> {
  const { items } = await getCollections();
  return items.filter((c) => c.kind !== "BOOK_CLUB" && c.books.some((b) => covered(b.book)));
}
