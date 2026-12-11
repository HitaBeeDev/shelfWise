import { connection } from "next/server";

import { cachedSeries } from "./cached-series";

/** A series page's data, or null (the page calls `notFound()`). */
export async function getSeries(slug: string) {
  await connection();
  return cachedSeries(slug);
}
