import { Module } from "@nestjs/common";

import { OpenLibraryModule } from "../open-library/open-library.module.js";
import { OrdersModule } from "../orders/orders.module.js";
import { ProductsModule } from "../products/products.module.js";
import { AdminAfterSalesController } from "./admin-after-sales.controller.js";
import { AdminAuthorsController } from "./admin-authors.controller.js";
import { AdminCatalogController } from "./admin-catalog.controller.js";
import { AdminCollectionsController } from "./admin-collections.controller.js";
import { AdminCustomersService } from "./admin-customers.service.js";
import { AdminDashboardService } from "./admin-dashboard.service.js";
import { AdminInventoryService } from "./admin-inventory.service.js";
import { AdminOrdersController } from "./admin-orders.controller.js";
import { AdminOrdersService } from "./admin-orders.service.js";
import { AdminReportsController } from "./admin-reports.controller.js";
import { AdminSearchInsightsService } from "./admin-search-insights.service.js";
import { AdminAuthorsService } from "./catalog/admin-authors.service.js";
import { AdminBookEditor } from "./catalog/admin-book-editor.service.js";
import { AdminBooksService } from "./catalog/admin-books.service.js";
import { AdminWorksService } from "./catalog/admin-works.service.js";
import { IsbnLookupService } from "./isbn-lookup.service.js";
import { IsbnLookupCache } from "./isbn-lookup/isbn-lookup-cache.js";
import { UploadsService } from "./uploads.service.js";

@Module({
  imports: [OpenLibraryModule, OrdersModule, ProductsModule],
  controllers: [
    AdminAfterSalesController,
    AdminCatalogController,
    AdminAuthorsController,
    AdminCollectionsController,
    AdminOrdersController,
    AdminReportsController,
  ],
  providers: [
    AdminBooksService,
    AdminBookEditor,
    AdminAuthorsService,
    AdminWorksService,
    AdminCustomersService,
    AdminDashboardService,
    AdminInventoryService,
    AdminOrdersService,
    AdminSearchInsightsService,
    IsbnLookupService,
    IsbnLookupCache,
    UploadsService,
  ],
})
export class AdminModule {}
