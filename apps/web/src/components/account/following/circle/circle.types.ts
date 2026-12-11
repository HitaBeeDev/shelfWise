import type { FollowedAuthor } from "@shelfwise/shared";

export type CircleEntryProps = {
  item: FollowedAuthor;
  onUnfollow: (slug: string) => Promise<void>;
};
