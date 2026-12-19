import { atRequestTime } from "./at-request-time";
import { cachedSearchShowcase } from "./cached-search-showcase";

/**
 * The home page's example searches (hero covers, smart discovery): a real search for a fixed query,
 * cached for hours. Unlike `getSearchResults` it shares one answer between visitors, so
 * it adds one search log row per cache refresh, not one per page view.
 */
export async function getSearchShowcase(q: string) {
  await atRequestTime();
  return cachedSearchShowcase(q);
}
