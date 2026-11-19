import { Module } from "@nestjs/common";

import { CollectionsController } from "./collections.controller.js";
import { CollectionsService } from "./collections.service.js";
import { PersonalShelvesController } from "./personal-shelves.controller.js";
import { PersonalShelvesService } from "./personal-shelves.service.js";
import { ProductsController } from "./products.controller.js";
import { ProductsService } from "./products.service.js";

/**
 * The catalog of editions (a product is one edition, one ISBN; the UI says "book"): listing with filters, the book page, "other formats" of the same work, similar books. Keeps Product.authorNames in step with its ProductAuthor rows (author-names.ts).
 *
 * Curated collections (CHECKLIST 25.2): staff picks, book club and seasonal shelves for
 * the homepage (CollectionsService; admin routes via AdminModule).
 *
 * ★ Personal shelves (CHECKLIST 25.2): next in a series you own, more by authors you
 * bought, like what you viewed, picked for you (PersonalShelvesService; the ranking rules
 * are pure functions in personal-ranking.ts).
 *
 * Contract routes: books.* (except reviews), collections.*, personal.*.
 */
@Module({
  controllers: [ProductsController, CollectionsController, PersonalShelvesController],
  providers: [ProductsService, CollectionsService, PersonalShelvesService],
  exports: [CollectionsService],
})
export class ProductsModule {}
