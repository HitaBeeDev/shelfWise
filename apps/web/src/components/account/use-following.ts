"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { endpoint } from "@/lib/api";
import { followKeys } from "@/lib/query-keys";

export function useFollowing() {
  const { user } = useUser();
  const userId = user?.id ?? "";
  return useQuery({
    queryKey: followKeys.mine(userId),
    queryFn: ({ signal }) => endpoint("account.following", { signal }),
    enabled: userId !== "",
  });
}
