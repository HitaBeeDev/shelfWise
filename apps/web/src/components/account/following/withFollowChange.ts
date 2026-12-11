import type { FollowedAuthors } from "@shelfwise/shared";

import type { WriterCard } from "./data/writer.types";

export type FollowTarget = Pick<WriterCard, "slug"> & Partial<WriterCard>;

/** The list as it will be once the API agrees: the writer moved to the top, or removed. */
export function withFollowChange(
  current: FollowedAuthors | undefined,
  writer: FollowTarget,
  on: boolean,
): FollowedAuthors {
  const items = (current?.items ?? []).filter((i) => i.author.slug !== writer.slug);
  if (!on) return { items };
  return {
    items: [
      {
        followedAt: new Date().toISOString(),
        author: {
          slug: writer.slug,
          name: writer.name ?? writer.slug,
          photo: writer.photo ?? null,
        },
        bookCount: writer.bookCount ?? 0,
      },
      ...items,
    ],
  };
}
