import { connection } from "next/server";

import { cachedBook } from "./cached-book";

/** One edition by slug, or null (the page calls `notFound()`). */
export async function getBook(slug: string) {
  await connection();
  return cachedBook(slug);
}
