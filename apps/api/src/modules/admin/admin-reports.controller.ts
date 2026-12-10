import { Body, Controller, Get, Param, Patch, Query } from "@nestjs/common";
import { contract, type UpdateStockInput } from "@shelfwise/shared";
import { ZodResponse } from "nestjs-zod";

import { QueryDto, ResponseDto, ValidationPipe } from "../../common/validation.js";
import { AdminCustomersService } from "./admin-customers.service.js";
import { AdminDashboardService } from "./admin-dashboard.service.js";
import { AdminInventoryService } from "./admin-inventory.service.js";
import { AdminSearchInsightsService } from "./admin-search-insights.service.js";
import { AdminBooksService } from "./catalog/admin-books.service.js";

class KpisResponse extends ResponseDto("admin.kpis") {}
class InventoryQuery extends QueryDto("admin.inventory.list") {}
class InventoryResponse extends ResponseDto("admin.inventory.list") {}
class InventoryRowResponse extends ResponseDto("admin.inventory.update") {}
class SearchInsightsQuery extends QueryDto("admin.searchInsights") {}
class SearchInsightsResponse extends ResponseDto("admin.searchInsights") {}
class CustomerListQuery extends QueryDto("admin.customers.list") {}
class CustomerListResponse extends ResponseDto("admin.customers.list") {}

@Controller("admin")
export class AdminReportsController {
  constructor(
    private readonly dashboard: AdminDashboardService,
    private readonly inventory: AdminInventoryService,
    private readonly customers: AdminCustomersService,
    private readonly searches: AdminSearchInsightsService,
    private readonly catalog: AdminBooksService,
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

  @Patch("inventory/:productId")
  @ZodResponse({ type: InventoryRowResponse })
  async updateStock(
    @Param("productId") productId: string,
    // A union can't be a DTO class, so the schema goes to the validation pipe directly.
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
