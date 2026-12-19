import { cacheTags, type GenreTree } from "@shelfwise/shared";
import { cacheTag } from "next/cache";

import { catalogLife } from "./catalog-life";
import { HOUR, serverGet } from "./server-get";

export async function cachedGenreTree(): Promise<GenreTree> {
  "use cache";
  const tags = [cacheTags.genres];
  cacheTag(...tags);
  catalogLife("hours");
  return (
    (await serverGet<GenreTree>("genres.tree", {}, {}, { shared: { tags, seconds: HOUR } })) ?? []
  );
}
