import { connection } from "next/server";

import { cachedAuthor } from "./cached-author";

export async function getAuthor(slug: string) {
  await connection();
  return cachedAuthor(slug);
}
