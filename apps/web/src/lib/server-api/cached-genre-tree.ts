import { cacheTags, type GenreTree } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedGenreTree(): Promise<GenreTree> {
  "use cache";
  cacheTag(cacheTags.genres);
  cacheLife("hours");
  return (await serverGet<GenreTree>("genres.tree")) ?? [];
}
