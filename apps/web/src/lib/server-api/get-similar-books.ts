import { atRequestTime } from "./at-request-time";
import { cachedSimilar } from "./cached-similar";

/** "Books like this": nearest by embedding, other editions of the work excluded (API). */
export async function getSimilarBooks(slug: string) {
  await atRequestTime();
  return cachedSimilar(slug);
}
