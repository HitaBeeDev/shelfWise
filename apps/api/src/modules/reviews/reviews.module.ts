import { Module } from "@nestjs/common";

/**
 * Reviews: one per user per edition, verified-purchase flag, keeps Product.ratingAvg / ratingCount in step.
 *
 * Contract routes: book review routes under /books/:slug.
 */
@Module({})
export class ReviewsModule {}
