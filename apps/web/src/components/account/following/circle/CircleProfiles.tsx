"use client";

import type { FollowedAuthor } from "@shelfwise/shared";
import { useRef } from "react";

import { useFlip } from "@/lib/use-flip/use-flip";
import { cn } from "@/lib/utils";

import { circleComposition } from "../data/circle-composition";
import { LIST } from "./circle-list-classes";
import { CircleHeader } from "./CircleHeader";
import { CircleProfile } from "./CircleProfile";
import { CircleRow } from "./CircleRow";
import { CircleTile } from "./CircleTile";
import { useCircleUnfollow } from "./useCircleUnfollow";

/** Profiles up to three writers, a directory up to twelve, then a compact list. */
export function CircleProfiles({ items }: { items: FollowedAuthor[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  const composition = circleComposition(items.length);
  useFlip(listRef, items.map((i) => i.author.slug).join("|"), composition);
  const unfollow = useCircleUnfollow(listRef);

  return (
    <section aria-labelledby="circle-title" className="grid gap-4">
      <CircleHeader count={items.length} />
      <ul ref={listRef} className={cn("relative", LIST[composition])}>
        {items.map((item, i) => (
          <li key={item.author.slug} data-flip={item.author.slug}>
            {composition === "profiles" ? (
              <CircleProfile item={item} n={i + 1} onUnfollow={unfollow} />
            ) : composition === "directory" ? (
              <CircleTile item={item} onUnfollow={unfollow} />
            ) : (
              <CircleRow item={item} onUnfollow={unfollow} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
