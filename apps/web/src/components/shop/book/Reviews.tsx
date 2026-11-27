"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { RatingStars } from "@/components/shop/RatingStars";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { useFormat, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { bookKeys } from "@/lib/query-keys";

import { ReviewForm } from "./ReviewForm";

const PAGE_SIZE = 5;
export function Reviews({ slug, title }: { slug: string; title: string }) {
  const t = useT();
  const format = useFormat();
  const query = useInfiniteQuery({
    queryKey: bookKeys.reviews(slug),
    queryFn: ({ pageParam, signal }) =>
      endpoint("books.reviews", {
        params: { slug },
        query: { page: pageParam, limit: PAGE_SIZE },
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pageInfo.page < last.pageInfo.totalPages ? last.pageInfo.page + 1 : undefined,
  });

  const summary = query.data?.pages[0]?.summary;
  const reviews = query.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="grid scroll-mt-24 gap-8">
      <h2 id="reviews-heading" className="font-serif text-3xl tracking-tight">
        {t("reviews.title")}
      </h2>

      <div className="grid gap-10 lg:grid-cols-[18rem_1fr]">
        <div className="grid content-start gap-6">
          {query.isPending ? (
            <SkeletonGroup label={t("reviews.loading")} className="grid gap-2">
              <Skeleton className="h-10 w-24" />
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-3 w-full" />
              ))}
            </SkeletonGroup>
          ) : summary && summary.ratingCount > 0 ? (
            <div className="grid gap-3">
              <p className="flex items-baseline gap-2">
                <span className="font-serif text-5xl">{summary.ratingAvg.toFixed(1)}</span>
                <span className="text-sm text-ink-muted">{t("reviews.outOf5")}</span>
              </p>
              <RatingStars rating={summary.ratingAvg} count={summary.ratingCount} />
              <ul className="grid gap-1.5" aria-label={t("reviews.byStars")}>
                {[5, 4, 3, 2, 1].map((stars) => {
                  const n = summary.distribution[stars - 1] ?? 0;
                  const pct = summary.ratingCount ? Math.round((n / summary.ratingCount) * 100) : 0;
                  return (
                    <li
                      key={stars}
                      className="grid grid-cols-[2.5rem_1fr_2rem] items-center gap-2 text-xs text-ink-muted"
                    >
                      <span>{stars} ★</span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-surface-sunken">
                        <span
                          className="block h-full rounded-full bg-star"
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="text-right tabular-nums">
                        {n}
                        <span className="sr-only">{t("reviews.withStars", { stars })}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          <ReviewForm slug={slug} title={title} />
        </div>

        <div className="grid content-start gap-6">
          {query.isError ? (
            <ErrorState
              error={query.error}
              title={t("reviews.error")}
              onRetry={() => void query.refetch()}
            />
          ) : query.isPending ? (
            <SkeletonGroup label={t("reviews.loading")} className="grid gap-6">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="grid gap-2">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ))}
            </SkeletonGroup>
          ) : reviews.length === 0 ? (
            <p className="text-ink-muted">{t("reviews.none")}</p>
          ) : (
            <>
              <ul className="grid gap-6">
                {reviews.map((review) => (
                  <li
                    key={review.id}
                    className="grid gap-2 border-b border-line pb-6 last:border-0"
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <RatingStars rating={review.rating} />
                      <span className="text-sm font-medium text-ink">{review.authorName}</span>
                      {review.verifiedPurchase && (
                        <Badge variant="success">{t("reviews.verified")}</Badge>
                      )}
                      <time dateTime={review.createdAt} className="text-xs text-ink-muted">
                        {format.shortDate(review.createdAt)}
                      </time>
                    </div>
                    <p className="max-w-prose text-pretty text-ink">{review.body}</p>
                  </li>
                ))}
              </ul>
              {query.hasNextPage && (
                <Button
                  variant="secondary"
                  className="justify-self-start"
                  loading={query.isFetchingNextPage}
                  onClick={() => void query.fetchNextPage()}
                >
                  {t("reviews.more")}
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
