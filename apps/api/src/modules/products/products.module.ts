import { Module } from "@nestjs/common";

import { OpenLibraryModule } from "../open-library/open-library.module.js";
import { CollectionsController } from "./collections.controller.js";
import { CollectionsService } from "./collections.service.js";
import { PersonalShelvesController } from "./personal-shelves.controller.js";
import { PersonalShelvesService } from "./personal-shelves.service.js";
import { ProductsController } from "./products.controller.js";
import { ProductsService } from "./products.service.js";
import { SeriesController } from "./series.controller.js";
import { SeriesService } from "./series.service.js";
import { SitemapController } from "./sitemap.controller.js";
import { SitemapService } from "./sitemap.service.js";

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
 * ★ Series pages (CHECKLIST 25.5): volumes with numbers, reading order, box sets,
 * companion books and which volumes a reader owns (SeriesService; the page is built by
 * pure functions in series-page.ts). The series are hand-checked seed data.
 *
 * The sitemap's slugs (SitemapService): active books, and the authors and series with one.
 *
 * Contract routes: books.* (except reviews), collections.*, personal.*, series.*, sitemap.*.
 */
@Module({
  imports: [OpenLibraryModule],
  controllers: [
    ProductsController,
    CollectionsController,
    PersonalShelvesController,
    SeriesController,
    SitemapController,
  ],
  providers: [
    ProductsService,
    CollectionsService,
    PersonalShelvesService,
    SeriesService,
    SitemapService,
  ],
  exports: [CollectionsService],
})
export class ProductsModule {}
