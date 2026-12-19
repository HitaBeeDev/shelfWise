import { atRequestTime } from "./at-request-time";
import { cachedAuthor } from "./cached-author";

export async function getAuthor(slug: string) {
  await atRequestTime();
  return cachedAuthor(slug);
}
