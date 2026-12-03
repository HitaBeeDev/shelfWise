import { Module } from "@nestjs/common";

import { OpenLibraryModule } from "../open-library/open-library.module.js";
import { OrdersModule } from "../orders/orders.module.js";
import { ProductsModule } from "../products/products.module.js";
import { AdminAfterSalesController } from "./admin-after-sales.controller.js";
import { AdminCatalogController } from "./admin-catalog.controller.js";
import { AdminCatalogService } from "./admin-catalog.service.js";
import { AdminCollectionsController } from "./admin-collections.controller.js";
import { AdminCustomersService } from "./admin-customers.service.js";
import { AdminDashboardService } from "./admin-dashboard.service.js";
import { AdminInventoryService } from "./admin-inventory.service.js";
import { AdminOrdersController } from "./admin-orders.controller.js";
import { AdminOrdersService } from "./admin-orders.service.js";
import { AdminReportsController } from "./admin-reports.controller.js";
import { AdminSearchInsightsService } from "./admin-search-insights.service.js";
import { AdminSpecialOrdersController } from "./admin-special-orders.controller.js";
import { IsbnLookupService } from "./isbn-lookup.service.js";
import { UploadsService } from "./uploads.service.js";

/**
 * The admin panel's API: dashboard KPIs, orders, books, authors, inventory, customers, search insights, special orders, collections. Admin-only; delegates to the domain modules.
 *
 * Contract routes: admin.*.
 */
@Module({
  imports: [OpenLibraryModule, OrdersModule, ProductsModule],
  controllers: [
    AdminAfterSalesController,
    AdminCatalogController,
    AdminCollectionsController,
    AdminOrdersController,
    AdminReportsController,
    AdminSpecialOrdersController,
  ],
  providers: [
    AdminCatalogService,
    AdminCustomersService,
    AdminDashboardService,
    AdminInventoryService,
    AdminOrdersService,
    AdminSearchInsightsService,
    IsbnLookupService,
    UploadsService,
  ],
})
export class AdminModule {}
