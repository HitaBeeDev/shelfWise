import { cacheTags, type GenreTree } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { HOUR, serverGet } from "./server-get";

export async function cachedGenreTree(): Promise<GenreTree> {
  "use cache";
  const tags = [cacheTags.genres];
  cacheTag(...tags);
  cacheLife("hours");
  return (
    (await serverGet<GenreTree>("genres.tree", {}, {}, { shared: { tags, seconds: HOUR } })) ?? []
  );
}
