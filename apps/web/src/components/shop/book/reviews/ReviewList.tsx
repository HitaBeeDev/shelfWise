"use client";

import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";

import { ReviewItem } from "./ReviewItem";
import { ReviewsLoading } from "./ReviewsLoading";
import type { useBookReviews } from "./use-book-reviews";

export function ReviewList({ query }: { query: ReturnType<typeof useBookReviews> }) {
  const t = useT();
  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title={t("reviews.error")}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (query.isPending) return <ReviewsLoading />;
  const reviews = query.data.pages.flatMap((p) => p.items);
  if (reviews.length === 0) return <p className="text-ink-muted">{t("reviews.none")}</p>;
  return (
    <>
      <ul className="grid gap-6">
        {reviews.map((review) => (
          <ReviewItem key={review.id} review={review} />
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
  );
}
