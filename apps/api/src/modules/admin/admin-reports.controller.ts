import { Body, Controller, Get, Param, Patch, Query } from "@nestjs/common";
import { contract, type UpdateStockInput } from "@shelfwise/shared";
import { ZodResponse } from "nestjs-zod";

import { QueryDto, ResponseDto, ValidationPipe } from "../../common/validation.js";
import { AdminCatalogService } from "./admin-catalog.service.js";
import { AdminCustomersService } from "./admin-customers.service.js";
import { AdminDashboardService } from "./admin-dashboard.service.js";
import { AdminInventoryService } from "./admin-inventory.service.js";
import { AdminSearchInsightsService } from "./admin-search-insights.service.js";

class KpisResponse extends ResponseDto("admin.kpis") {}
class InventoryQuery extends QueryDto("admin.inventory.list") {}
class InventoryResponse extends ResponseDto("admin.inventory.list") {}
class InventoryRowResponse extends ResponseDto("admin.inventory.update") {}
class SearchInsightsQuery extends QueryDto("admin.searchInsights") {}
class SearchInsightsResponse extends ResponseDto("admin.searchInsights") {}
class CustomerListQuery extends QueryDto("admin.customers.list") {}
class CustomerListResponse extends ResponseDto("admin.customers.list") {}

/** Dashboard numbers, stock levels (and stock edits), customers, search insights (ADMIN only). */
@Controller("admin")
export class AdminReportsController {
  constructor(
    private readonly dashboard: AdminDashboardService,
    private readonly inventory: AdminInventoryService,
    private readonly customers: AdminCustomersService,
    private readonly searches: AdminSearchInsightsService,
    private readonly catalog: AdminCatalogService,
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

  /** Restock, correct the count, or change the alert threshold. */
  @Patch("inventory/:productId")
  @ZodResponse({ type: InventoryRowResponse })
  async updateStock(
    @Param("productId") productId: string,
    // A union (one shape per mode) can't be a DTO class: the contract's schema goes to the
    // same validation pipe directly, as for the order status route.
    @Body(new ValidationPipe(contract["admin.inventory.update"].body)) body: UpdateStockInput,
  ) {
    await this.catalog.updateStock(productId, body);
    return this.inventory.row(productId);
  }

  @Get("search-insights")
  @ZodResponse({ type: SearchInsightsResponse })
  searchInsights(@Query() query: SearchInsightsQuery) {
    return this.searches.insights(query.days);
  }

  @Get("customers")
  @ZodResponse({ type: CustomerListResponse })
  listCustomers(@Query() query: CustomerListQuery) {
    return this.customers.list(query);
  }
}
