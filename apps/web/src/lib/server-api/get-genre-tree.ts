import { atRequestTime } from "./at-request-time";
import { cachedGenreTree } from "./cached-genre-tree";

export async function getGenreTree() {
  await atRequestTime();
  return cachedGenreTree();
}
