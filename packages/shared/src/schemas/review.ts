import { z } from "zod";

import { idSchema, pageQuerySchema, paginatedSchema, timestampSchema } from "./common";

export const REVIEW_BODY_MIN = 10;
export const REVIEW_BODY_MAX = 2000;

const ratingSchema = z.number().int().min(1, "Choose a star rating.").max(5);

export const reviewSchema = z.object({
  id: idSchema,
  rating: ratingSchema,
  body: z.string(),
  /** First name + last initial ("Anna K."), never the email. */
  authorName: z.string(),
  /** Computed by the server from the user's paid orders, never sent by the client. */
  verifiedPurchase: z.boolean(),
  createdAt: timestampSchema,
});
export type Review = z.infer<typeof reviewSchema>;

export const reviewListQuerySchema = pageQuerySchema;

export const reviewListResponseSchema = paginatedSchema(reviewSchema).extend({
  summary: z.object({
    ratingAvg: z.number().min(0).max(5),
    ratingCount: z.number().int().nonnegative(),
    /** Count per star, index 0 = 1 star … index 4 = 5 stars. */
    distribution: z.tuple([
      z.number().int(),
      z.number().int(),
      z.number().int(),
      z.number().int(),
      z.number().int(),
    ]),
  }),
});
export type ReviewListResponse = z.infer<typeof reviewListResponseSchema>;

/** One review per user per book; posting again replaces it. */
export const createReviewInputSchema = z.object({
  rating: ratingSchema,
  body: z.string().trim().min(REVIEW_BODY_MIN).max(REVIEW_BODY_MAX),
});
export type CreateReviewInput = z.infer<typeof createReviewInputSchema>;
