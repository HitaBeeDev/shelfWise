import { Module } from "@nestjs/common";

import { OrdersModule } from "../orders/orders.module.js";
import { AdminCatalogController } from "./admin-catalog.controller.js";
import { AdminCatalogService } from "./admin-catalog.service.js";
import { AdminCustomersService } from "./admin-customers.service.js";
import { AdminDashboardService } from "./admin-dashboard.service.js";
import { AdminInventoryService } from "./admin-inventory.service.js";
import { AdminOrdersController } from "./admin-orders.controller.js";
import { AdminOrdersService } from "./admin-orders.service.js";
import { AdminReportsController } from "./admin-reports.controller.js";
import { UploadsService } from "./uploads.service.js";

/**
 * The admin panel's API: dashboard KPIs, orders, books, authors, inventory, customers, search insights. Admin-only; delegates to the domain modules.
 *
 * Contract routes: admin.*.
 */
@Module({
  imports: [OrdersModule],
  controllers: [AdminCatalogController, AdminOrdersController, AdminReportsController],
  providers: [
    AdminCatalogService,
    AdminCustomersService,
    AdminDashboardService,
    AdminInventoryService,
    AdminOrdersService,
    UploadsService,
  ],
})
export class AdminModule {}
