import { type BookListQueryInput } from "@shelfwise/shared";

import { atRequestTime } from "./at-request-time";
import { cachedBooks } from "./cached-books";

export async function getBooks(query: BookListQueryInput) {
  await atRequestTime();
  return cachedBooks(query);
}
