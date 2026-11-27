"use client";

import type { FollowedAuthor, FollowedAuthors } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";

import { useUser } from "@/components/providers/AuthProvider";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { Link, useFormat, useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { followKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

/**
 * ★ Account → Following (CHECKLIST 25.5): the authors I follow, newest first, each with a
 * link to their page and "Unfollow" (at once, put back with a toast if it fails). This is
 * where the new-book email's "Stop following" link lands.
 */
export function FollowingView() {
  const { user } = useUser();
  const key = followKeys.mine(user?.id ?? "");
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();

  const list = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("account.following", { signal }),
    enabled: user !== null,
  });

  const unfollow = useMutation({
    mutationFn: (slug: string) => endpoint("authors.unfollow", { params: { slug } }),
    onMutate: async (slug) => {
      await queryClient.cancelQueries({ queryKey: key, exact: true });
      const before = queryClient.getQueryData<FollowedAuthors>(key);
      queryClient.setQueryData<FollowedAuthors>(key, (current) => ({
        items: (current?.items ?? []).filter((item) => item.author.slug !== slug),
      }));
      return { before };
    },
    onError: (error, _slug, context) => {
      queryClient.setQueryData(key, context?.before);
      toast({
        title: t("following.unfollowFailed"),
        description: error instanceof ApiError ? localize(error.message) : undefined,
        variant: "error",
      });
    },
    onSettled: (_data, _error, slug) => {
      void queryClient.invalidateQueries({ queryKey: key, exact: true });
      void queryClient.invalidateQueries({ queryKey: followKeys.status(user?.id ?? "", slug) });
    },
  });

  if (list.isPending) {
    return (
      <ul aria-hidden className="grid gap-3">
        {Array.from({ length: 3 }, (_, i) => (
          <li key={i} className="flex items-center gap-4">
            <Skeleton className="size-12 rounded-full" />
            <Skeleton className="h-5 w-48" />
          </li>
        ))}
      </ul>
    );
  }
  if (list.isError) {
    return (
      <ErrorState
        error={list.error}
        title={t("following.error")}
        onRetry={() => void list.refetch()}
      />
    );
  }
  const items = list.data.items;
  if (items.length === 0) {
    return (
      <EmptyState
        title={t("following.empty")}
        description={t("following.emptyHint")}
        action={
          <Link href={routes.books()} className={buttonClasses({ variant: "secondary" })}>
            {t("following.browse")}
          </Link>
        }
      />
    );
  }
  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {t(items.length === 1 ? "following.count.one" : "following.count.other", {
          count: items.length,
        })}
      </p>
      <ul className="grid divide-y divide-line rounded-md border border-line bg-surface">
        {items.map((item) => (
          <FollowedRow
            key={item.author.slug}
            item={item}
            onUnfollow={() => unfollow.mutate(item.author.slug)}
          />
        ))}
      </ul>
    </div>
  );
}

function FollowedRow({ item, onUnfollow }: { item: FollowedAuthor; onUnfollow: () => void }) {
  const { author, bookCount, followedAt } = item;
  const t = useT();
  const format = useFormat();
  return (
    <li className="flex items-center gap-4 p-4">
      {author.photo ? (
        <Image
          src={author.photo.url}
          alt=""
          width={author.photo.width}
          height={author.photo.height}
          sizes="48px"
          className="size-12 shrink-0 rounded-full bg-surface-sunken object-cover object-top"
        />
      ) : (
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-sunken font-serif text-lg text-ink-muted"
        >
          {author.name.charAt(0)}
        </span>
      )}
      <div className="grid min-w-0 flex-1 gap-0.5">
        <Link
          href={routes.author(author.slug)}
          className="truncate font-medium text-ink underline-offset-4 hover:underline"
        >
          {author.name}
        </Link>
        <p className="text-sm text-ink-muted">
          {t(bookCount === 1 ? "following.books.one" : "following.books.other", {
            count: bookCount,
          })}
          {t("following.since", { date: format.shortDate(followedAt) })}
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={onUnfollow}
        aria-label={t("following.unfollowName", { name: author.name })}
      >
        {t("following.unfollow")}
      </Button>
    </li>
  );
}
