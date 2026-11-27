"use client";

import type { FollowStatus } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { followKeys } from "@/lib/query-keys";

/**
 * ★ Following one author (CHECKLIST 25.5): whether I do, and a toggle. Optimistic (the
 * button flips at once) with rollback and a toast if the API says no; the account's
 * Following list is refetched after. Signed out: `signedIn` false, nothing is asked.
 */
export function useFollow(slug: string) {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const key = followKeys.status(userId ?? "", slug);
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();

  const status = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("authors.followStatus", { params: { slug }, signal }),
    enabled: userId !== null,
    staleTime: 60_000,
  });

  const toggle = useMutation({
    mutationFn: async (on: boolean) => {
      if (on) await endpoint("authors.follow", { params: { slug } });
      else await endpoint("authors.unfollow", { params: { slug } });
    },
    onMutate: async (on) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<FollowStatus>(key);
      queryClient.setQueryData<FollowStatus>(key, { following: on });
      return { before };
    },
    onError: (error, on, context) => {
      queryClient.setQueryData(key, context?.before);
      toast({
        title: t(on ? "followToast.followFailed" : "followToast.unfollowFailed"),
        description: error instanceof ApiError ? localize(error.message) : undefined,
        variant: "error",
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: key });
      void queryClient.invalidateQueries({ queryKey: followKeys.mine(userId ?? ""), exact: true });
    },
  });

  const following = status.data?.following ?? false;
  return {
    signedIn: userId !== null,
    following,
    isLoading: userId !== null && status.isPending,
    toggle: () => toggle.mutate(!following),
  };
}
