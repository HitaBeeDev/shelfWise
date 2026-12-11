"use client";

import { useT } from "@/i18n/client/use-t";

import { ReviewForm } from "./ReviewForm";
import { RatingSummary } from "./reviews/RatingSummary";
import { ReviewList } from "./reviews/ReviewList";
import { SummaryLoading } from "./reviews/SummaryLoading";
import { useBookReviews } from "./reviews/use-book-reviews";

export function Reviews({ slug, title }: { slug: string; title: string }) {
  const t = useT();
  const query = useBookReviews(slug);
  const summary = query.data?.pages[0]?.summary;

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="grid gap-8">
      <h2 id="reviews-heading" className="font-serif text-3xl tracking-tight">
        {t("reviews.title")}
      </h2>
      <div className="grid gap-10 lg:grid-cols-[18rem_1fr]">
        <div className="grid content-start gap-6">
          {query.isPending ? (
            <SummaryLoading />
          ) : summary && summary.ratingCount > 0 ? (
            <RatingSummary summary={summary} />
          ) : null}
          <ReviewForm slug={slug} title={title} />
        </div>
        <div className="grid content-start gap-6">
          <ReviewList query={query} />
        </div>
      </div>
    </section>
  );
}
