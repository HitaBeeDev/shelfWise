import { Module } from "@nestjs/common";

import { OpenLibraryModule } from "../open-library/open-library.module.js";
import { BookDetailService } from "./book-detail/book-detail.service.js";
import { SimilarBooksService } from "./book-detail/similar-books.service.js";
import { CatalogFacetsService } from "./catalog/catalog-facets.service.js";
import { CatalogListService } from "./catalog/catalog-list.service.js";
import { LiveBookList } from "./catalog/live-book-list.service.js";
import { ShopBookList } from "./catalog/shop-book-list.service.js";
import { AdminCollectionsService } from "./collections/admin-collections.service.js";
import { CollectionEditor } from "./collections/collection-editor.service.js";
import { CollectionsController } from "./collections/collections.controller.js";
import { CollectionsService } from "./collections/collections.service.js";
import { PersonalShelvesModule } from "./personal-shelves/personal-shelves.module.js";
import { ProductsController } from "./products.controller.js";
import { SeriesController } from "./series/series.controller.js";
import { SeriesService } from "./series/series.service.js";
import { SitemapController } from "./sitemap.controller.js";
import { SitemapService } from "./sitemap.service.js";

@Module({
  imports: [OpenLibraryModule, PersonalShelvesModule],
  controllers: [ProductsController, CollectionsController, SeriesController, SitemapController],
  providers: [
    CatalogListService,
    LiveBookList,
    ShopBookList,
    CatalogFacetsService,
    BookDetailService,
    SimilarBooksService,
    CollectionsService,
    AdminCollectionsService,
    CollectionEditor,
    SeriesService,
    SitemapService,
  ],
  exports: [AdminCollectionsService, CollectionEditor],
})
export class ProductsModule {}
