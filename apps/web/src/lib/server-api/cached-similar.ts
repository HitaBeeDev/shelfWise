import { cacheTags, type SimilarBooksResponse } from "@shelfwise/shared";
import { cacheTag } from "next/cache";

import { catalogLife } from "./catalog-life";
import { DAY, serverGet } from "./server-get";

export async function cachedSimilar(slug: string): Promise<SimilarBooksResponse> {
  "use cache";
  const tags = [cacheTags.books, cacheTags.book(slug)];
  cacheTag(...tags);
  catalogLife("days");
  return (
    (await serverGet<SimilarBooksResponse>(
      "books.similar",
      { slug },
      {},
      { shared: { tags, seconds: DAY } },
    )) ?? { items: [] }
  );
}
