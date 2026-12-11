import { connection } from "next/server";

import { cachedSimilar } from "./cached-similar";

/** "Books like this": nearest by embedding, other editions of the work excluded (API). */
export async function getSimilarBooks(slug: string) {
  await connection();
  return cachedSimilar(slug);
}
