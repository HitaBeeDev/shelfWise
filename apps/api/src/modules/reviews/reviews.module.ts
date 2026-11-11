import { Module } from "@nestjs/common";

import { ReviewsController } from "./reviews.controller.js";
import { ReviewsService } from "./reviews.service.js";

/**
 * Reviews: one per user per edition, verified-purchase flag, keeps Product.ratingAvg / ratingCount in step.
 *
 * Contract routes: book review routes under /books/:slug.
 */
@Module({ controllers: [ReviewsController], providers: [ReviewsService] })
export class ReviewsModule {}
