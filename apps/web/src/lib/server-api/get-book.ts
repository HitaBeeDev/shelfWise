import { atRequestTime } from "./at-request-time";
import { cachedBook } from "./cached-book";

/** One edition by slug, or null (the page calls `notFound()`). */
export async function getBook(slug: string) {
  await atRequestTime();
  return cachedBook(slug);
}
