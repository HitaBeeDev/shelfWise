import type { FollowedAuthors } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { withFollowChange } from "./withFollowChange";

const followed = (slug: string) => ({
  followedAt: "2026-11-01T10:00:00Z",
  author: { slug, name: slug, photo: null },
  bookCount: 1,
});
const list: FollowedAuthors = { items: [followed("a"), followed("b")] };

describe("withFollowChange", () => {
  it("removes an unfollowed writer", () => {
    expect(withFollowChange(list, { slug: "a" }, false).items.map((i) => i.author.slug)).toEqual([
      "b",
    ]);
  });

  it("puts a followed writer first, once, filling what the card doesn't know", () => {
    const next = withFollowChange(list, { slug: "b" }, true);
    expect(next.items.map((i) => i.author.slug)).toEqual(["b", "a"]);
    expect(next.items[0]).toMatchObject({
      author: { slug: "b", name: "b", photo: null },
      bookCount: 0,
    });
  });

  it("starts a list when there is none yet", () => {
    expect(withFollowChange(undefined, { slug: "c", name: "C" }, true).items).toHaveLength(1);
  });
});
