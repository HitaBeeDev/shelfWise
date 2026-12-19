import { atRequestTime } from "./at-request-time";
import { cachedCollections } from "./cached-collections";

/** The curated shelves showing today. */
export async function getCollections() {
  await atRequestTime();
  return cachedCollections();
}
