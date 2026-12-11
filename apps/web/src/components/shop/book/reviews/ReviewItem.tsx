"use client";

import type { EndpointResponse } from "@shelfwise/shared";

import { RatingStars } from "@/components/shop/RatingStars";
import { Badge } from "@/components/ui/Badge";
import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";

export function ReviewItem({
  review,
}: {
  review: EndpointResponse<"books.reviews">["items"][number];
}) {
  const t = useT();
  const format = useFormat();
  return (
    <li className="grid gap-2 border-b border-line pb-6 last:border-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <RatingStars rating={review.rating} />
        <span className="text-sm font-medium text-ink">{review.authorName}</span>
        {review.verifiedPurchase && <Badge variant="success">{t("reviews.verified")}</Badge>}
        <time dateTime={review.createdAt} className="text-xs text-ink-muted">
          {format.shortDate(review.createdAt)}
        </time>
      </div>
      <p className="max-w-prose text-pretty text-ink">{review.body}</p>
    </li>
  );
}
