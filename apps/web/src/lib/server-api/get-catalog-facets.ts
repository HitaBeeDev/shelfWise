import { atRequestTime } from "./at-request-time";
import { cachedFacets } from "./cached-facets";

/** The sidebar's author and publisher lists for a genre (or all books). */
export async function getCatalogFacets(genre?: string) {
  await atRequestTime();
  return cachedFacets(genre);
}
