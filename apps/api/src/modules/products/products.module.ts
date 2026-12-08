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
