import { getBooks } from "@/lib/server-api/get-books";

import { distinct } from "./distinct";

export async function loadBestsellers(limit = 10) {
  const { items } = await getBooks({ sort: "bestselling", inStock: true, limit: 40 });
  return distinct(items).slice(0, limit);
}
