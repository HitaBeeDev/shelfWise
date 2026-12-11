import { connection } from "next/server";

import { cachedCollections } from "./cached-collections";

/** The curated shelves showing today. */
export async function getCollections() {
  await connection();
  return cachedCollections();
}
