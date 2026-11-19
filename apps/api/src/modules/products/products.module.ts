import { Module } from "@nestjs/common";

import { CollectionsController } from "./collections.controller.js";
import { CollectionsService } from "./collections.service.js";
import { ProductsController } from "./products.controller.js";
import { ProductsService } from "./products.service.js";

/**
 * The catalog of editions (a product is one edition, one ISBN; the UI says "book"): listing with filters, the book page, "other formats" of the same work, similar books. Keeps Product.authorNames in step with its ProductAuthor rows (author-names.ts).
 *
 * Curated collections (CHECKLIST 25.2): staff picks, book club and seasonal shelves for
 * the homepage (CollectionsService; admin routes via AdminModule).
 *
 * Contract routes: books.* (except reviews), collections.*.
 */
@Module({
  controllers: [ProductsController, CollectionsController],
  providers: [ProductsService, CollectionsService],
  exports: [CollectionsService],
})
export class ProductsModule {}
