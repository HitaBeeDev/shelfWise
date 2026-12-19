import { atRequestTime } from "./at-request-time";
import { cachedCollection } from "./cached-collection";

/** One curated collection, or null when it isn't showing (the page calls `notFound()`). */
export async function getCollection(slug: string) {
  await atRequestTime();
  return cachedCollection(slug);
}
