"use client";

import { useFollowing } from "@/components/account/use-following";
import { useUser } from "@/components/providers/auth/use-user";

import { useFollowChange } from "./use-follow-change";
import type { FollowTarget } from "./withFollowChange";

export function useCircle() {
  const { user } = useUser();
  const list = useFollowing();
  const change = useFollowChange(user?.id ?? "");
  const items = list.data?.items ?? [];
  return {
    list,
    items,
    follows: (slug: string) => items.some((i) => i.author.slug === slug),
    /** Rejects after rolling back if the API refused. */
    setFollowing: (writer: FollowTarget, on: boolean) => change.mutateAsync({ writer, on }),
  };
}
