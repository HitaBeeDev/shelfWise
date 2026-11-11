import { Module } from "@nestjs/common";

import { AdminCatalogController } from "./admin-catalog.controller.js";
import { AdminCatalogService } from "./admin-catalog.service.js";
import { UploadsService } from "./uploads.service.js";

/**
 * The admin panel's API: dashboard KPIs, orders, books, authors, inventory, customers, search insights. Admin-only; delegates to the domain modules.
 *
 * Contract routes: admin.*.
 */
@Module({ controllers: [AdminCatalogController], providers: [AdminCatalogService, UploadsService] })
export class AdminModule {}
