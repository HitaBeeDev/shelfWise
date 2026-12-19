import { cacheTags, type GenreTree } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedGenreTree(): Promise<GenreTree> {
  // Remote: shared between serverless instances, whose own memory rarely outlives a request.
  "use cache: remote";
  cacheTag(cacheTags.genres);
  cacheLife("hours");
  return (await serverGet<GenreTree>("genres.tree")) ?? [];
}
