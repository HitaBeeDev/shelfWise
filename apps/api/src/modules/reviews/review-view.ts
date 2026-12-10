import type { Review, ReviewListResponse } from "@shelfwise/shared";

/** "Anna Katharina Klein" → "Anna K."; never the email. */
export function publicName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]! : "";
  return last ? `${first} ${last.charAt(0).toUpperCase()}.` : first;
}

export const reviewSelect = {
  id: true,
  rating: true,
  body: true,
  verifiedPurchase: true,
  createdAt: true,
  user: { select: { name: true } },
} as const;

export function toReview(row: {
  id: string;
  rating: number;
  body: string;
  verifiedPurchase: boolean;
  createdAt: Date;
  user: { name: string };
}): Review {
  const { user, createdAt, ...review } = row;
  return { ...review, authorName: publicName(user.name), createdAt: createdAt.toISOString() };
}

/** Stars 1–5 counted per rating, with the average to one decimal. */
export function ratingSummary(
  groups: { rating: number; _count: { _all: number } }[],
): ReviewListResponse["summary"] {
  const distribution: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const g of groups) distribution[g.rating - 1] = g._count._all;
  const ratingCount = distribution.reduce((a, b) => a + b, 0);
  const total = distribution.reduce((sum, n, i) => sum + n * (i + 1), 0);
  return {
    ratingAvg: ratingCount ? Math.round((total / ratingCount) * 10) / 10 : 0,
    ratingCount,
    distribution,
  };
}
