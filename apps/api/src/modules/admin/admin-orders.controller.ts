import { Body, Controller, Param, Patch, UseGuards } from "@nestjs/common";
import { contract, type UpdateOrderStatusInput } from "@shelfwise/shared";
import { ZodResponse } from "nestjs-zod";

import { AdminGuard } from "../../common/admin.guard.js";
import { ResponseDto, ValidationPipe } from "../../common/validation.js";
import { OrderActionsService } from "../orders/order-actions.service.js";
import { OrdersService } from "../orders/orders.service.js";

class AdminOrderResponse extends ResponseDto("admin.orders.updateStatus") {}

/** Admin order routes; the order domain lives in OrdersModule. Guarded until Phase 10. */
@Controller("admin/orders")
@UseGuards(AdminGuard)
export class AdminOrdersController {
  constructor(
    private readonly actions: OrderActionsService,
    private readonly orders: OrdersService,
  ) {}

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
