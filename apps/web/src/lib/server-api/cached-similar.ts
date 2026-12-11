import { cacheTags, type SimilarBooksResponse } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedSimilar(slug: string): Promise<SimilarBooksResponse> {
  "use cache";
  cacheTag(cacheTags.books, cacheTags.book(slug));
  cacheLife("days");
  return (await serverGet<SimilarBooksResponse>("books.similar", { slug })) ?? { items: [] };
}
