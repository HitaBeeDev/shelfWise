"use client";

import type { FollowedAuthors } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { followKeys } from "@/lib/query-keys/account-keys";

import { type FollowTarget, withFollowChange } from "./withFollowChange";

/**
 * Optimistic in both the list and that author's own follow status, so the count, the
 * button and the circle change together; a refusal rolls both back.
 */
export function useFollowChange(userId: string) {
  const key = followKeys.mine(userId);
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();

  return useMutation({
    mutationFn: async ({ writer, on }: { writer: FollowTarget; on: boolean }) => {
      if (on) await endpoint("authors.follow", { params: { slug: writer.slug } });
      else await endpoint("authors.unfollow", { params: { slug: writer.slug } });
    },
    onMutate: async ({ writer, on }) => {
      const status = followKeys.status(userId, writer.slug);
      await queryClient.cancelQueries({ queryKey: key, exact: true });
      await queryClient.cancelQueries({ queryKey: status });
      const before = queryClient.getQueryData<FollowedAuthors>(key);
      const beforeStatus = queryClient.getQueryData(status);
      queryClient.setQueryData<FollowedAuthors>(key, (current) =>
        withFollowChange(current, writer, on),
      );
      queryClient.setQueryData(status, { following: on });
      return { before, beforeStatus };
    },
    onError: (error, { writer, on }, context) => {
      queryClient.setQueryData(key, context?.before);
      queryClient.setQueryData(followKeys.status(userId, writer.slug), context?.beforeStatus);
      toast({
        title: t(on ? "followToast.followFailed" : "followToast.unfollowFailed"),
        description: error instanceof ApiError ? localize(error.message) : undefined,
        variant: "error",
      });
    },
    onSettled: (_data, _error, { writer }) => {
      void queryClient.invalidateQueries({ queryKey: key, exact: true });
      void queryClient.invalidateQueries({ queryKey: followKeys.status(userId, writer.slug) });
    },
  });
}
