import { connection } from "next/server";

import { cachedGenreTree } from "./cached-genre-tree";

export async function getGenreTree() {
  await connection();
  return cachedGenreTree();
}
