import { Body, Controller, Get, Param, Patch, Query } from "@nestjs/common";
import { contract, type UpdateOrderStatusInput } from "@shelfwise/shared";
import { ZodResponse } from "nestjs-zod";

import { QueryDto, ResponseDto, ValidationPipe } from "../../common/validation.js";
import { OrderActionsService } from "../orders/order-actions.service.js";
import { OrdersService } from "../orders/orders.service.js";
import { AdminOrdersService } from "./admin-orders.service.js";

class AdminOrderResponse extends ResponseDto("admin.orders.updateStatus") {}
class AdminOrderListQuery extends QueryDto("admin.orders.list") {}
class AdminOrderListResponse extends ResponseDto("admin.orders.list") {}
class AdminOrderDetailResponse extends ResponseDto("admin.orders.get") {}

/** Admin order routes (ADMIN only, ContractAuthGuard); the order domain lives in OrdersModule. */
@Controller("admin/orders")
export class AdminOrdersController {
  constructor(
    private readonly actions: OrderActionsService,
    private readonly orders: OrdersService,
    private readonly list: AdminOrdersService,
  ) {}

  @Get()
  @ZodResponse({ type: AdminOrderListResponse })
  listOrders(@Query() query: AdminOrderListQuery) {
    return this.list.list(query);
  }

  @Get(":id")
  @ZodResponse({ type: AdminOrderDetailResponse })
  getOrder(@Param("id") id: string) {
    return this.orders.getById(id);
  }

  /** ★ Fulfil, ship (tracking number), deliver or cancel (+ refund) one order. */
  @Patch(":id/status")
  @ZodResponse({ type: AdminOrderResponse })
  async updateStatus(
    @Param("id") id: string,
    // A union (one shape per action) can't be a DTO class, so the contract's schema is
    // given to the same validation pipe directly: same 400 body as every other route.
    @Body(new ValidationPipe(contract["admin.orders.updateStatus"].body))
    body: UpdateOrderStatusInput,
  ) {
    await this.actions.apply(id, body);
    return this.orders.getById(id);
  }
}
