import type { FollowedAuthor } from "@shelfwise/shared";

import type { WriterCard } from "../data/writer.types";

/** What the Following list itself knows, until the author's page data arrives. */
export const fallbackCard = (item: FollowedAuthor): WriterCard => ({
  slug: item.author.slug,
  name: item.author.name,
  photo: item.author.photo,
  bookCount: item.bookCount,
  genres: [],
  covers: [],
});
