"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { followKeys } from "@/lib/query-keys/account-keys";

export function useFollowing() {
  const { user } = useUser();
  const userId = user?.id ?? "";
  return useQuery({
    queryKey: followKeys.mine(userId),
    queryFn: ({ signal }) => endpoint("account.following", { signal }),
    enabled: userId !== "",
  });
}
