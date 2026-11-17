import { Controller, Get, Query } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { QueryDto, ResponseDto } from "../../common/validation.js";
import { AdminCustomersService } from "./admin-customers.service.js";
import { AdminDashboardService } from "./admin-dashboard.service.js";
import { AdminInventoryService } from "./admin-inventory.service.js";

class KpisResponse extends ResponseDto("admin.kpis") {}
class InventoryQuery extends QueryDto("admin.inventory.list") {}
class InventoryResponse extends ResponseDto("admin.inventory.list") {}
class CustomerListQuery extends QueryDto("admin.customers.list") {}
class CustomerListResponse extends ResponseDto("admin.customers.list") {}

/** The admin's read-only views: dashboard numbers, stock levels, customers (ADMIN only). */
@Controller("admin")
export class AdminReportsController {
  constructor(
    private readonly dashboard: AdminDashboardService,
    private readonly inventory: AdminInventoryService,
    private readonly customers: AdminCustomersService,
  ) {}

  @Get("kpis")
  @ZodResponse({ type: KpisResponse })
  kpis() {
    return this.dashboard.kpis();
  }

  @Get("inventory")
  @ZodResponse({ type: InventoryResponse })
  listInventory(@Query() query: InventoryQuery) {
    return this.inventory.list(query);
  }

  @Get("customers")
  @ZodResponse({ type: CustomerListResponse })
  listCustomers(@Query() query: CustomerListQuery) {
    return this.customers.list(query);
  }
}
