import type { CatalogShelf } from "@shelfwise/shared";

import type { DiscoveryQuery } from "../../open-library/queries.js";

/** What each catalog shelf asks for, live or from the shop's own books. */
export function shelfQuery(
  shelf: CatalogShelf,
  now = new Date(),
): Pick<DiscoveryQuery, "genre" | "firstPublishedFrom"> {
  switch (shelf) {
    case "new":
      return { firstPublishedFrom: now.getUTCFullYear() - 1 };
    case "popular":
      return {};
    case "modern-fiction":
      return { genre: "literary" };
    case "non-fiction":
      return { genre: "non-fiction" };
    case "classics":
      return { genre: "classics" };
  }
}
