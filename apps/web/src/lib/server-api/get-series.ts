import { atRequestTime } from "./at-request-time";
import { cachedSeries } from "./cached-series";

/** A series page's data, or null (the page calls `notFound()`). */
export async function getSeries(slug: string) {
  await atRequestTime();
  return cachedSeries(slug);
}
