"use client";

import type { AuthorDetail, FollowedAuthors } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { authorKeys, followKeys } from "@/lib/query-keys";

import { type WriterCard, writerCard } from "./writers";

/**
 * ★ The reader's circle: the authors they follow (the account's one Following query,
 * shared with the author pages' buttons and the overview) and following or unfollowing
 * from here. Both are optimistic in the list and in that author's own follow status, so
 * the count, the button and the circle change at once; a refusal puts both back with a
 * toast saying why. Signed out: nothing is asked.
 */
export function useCircle() {
  const { user } = useUser();
  const userId = user?.id ?? "";
  const key = followKeys.mine(userId);
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();

  const list = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("account.following", { signal }),
    enabled: userId !== "",
  });

  const change = useMutation({
    mutationFn: async ({ writer, on }: { writer: Pick<WriterCard, "slug">; on: boolean }) => {
      if (on) await endpoint("authors.follow", { params: { slug: writer.slug } });
      else await endpoint("authors.unfollow", { params: { slug: writer.slug } });
    },
    onMutate: async ({ writer, on }) => {
      const status = followKeys.status(userId, writer.slug);
      await queryClient.cancelQueries({ queryKey: key, exact: true });
      await queryClient.cancelQueries({ queryKey: status });
      const before = queryClient.getQueryData<FollowedAuthors>(key);
      const beforeStatus = queryClient.getQueryData(status);
      queryClient.setQueryData<FollowedAuthors>(key, (current) => {
        const items = (current?.items ?? []).filter((i) => i.author.slug !== writer.slug);
        if (!on) return { items };
        const full = writer as Partial<WriterCard> & { slug: string };
        return {
          items: [
            {
              followedAt: new Date().toISOString(),
              author: { slug: full.slug, name: full.name ?? full.slug, photo: full.photo ?? null },
              bookCount: full.bookCount ?? 0,
            },
            ...items,
          ],
        };
      });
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

  const items = list.data?.items ?? [];
  return {
    list,
    items,
    follows: (slug: string) => items.some((i) => i.author.slug === slug),
    /** Resolves when the API has answered; rejects (after rolling back) if it refused. */
    setFollowing: (writer: Pick<WriterCard, "slug"> & Partial<WriterCard>, on: boolean) =>
      change.mutateAsync({ writer, on }),
  };
}

/** One author's page data (books, genres, portrait), cached; for cards not loaded yet. */
export function useWriter(slug: string, initial?: WriterCard) {
  const query = useQuery({
    queryKey: authorKeys.detail(slug),
    queryFn: ({ signal }) => endpoint("authors.get", { params: { slug }, signal }),
    staleTime: 10 * 60_000,
    enabled: !initial,
  });
  const detail: AuthorDetail | undefined = query.data;
  return { card: initial ?? (detail ? writerCard(detail) : null), query };
}
