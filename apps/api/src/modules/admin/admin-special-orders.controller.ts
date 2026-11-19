import { Body, Controller, Get, Param, Patch, Query } from "@nestjs/common";
import { contract, type UpdateSpecialOrderInput } from "@shelfwise/shared";
import { ZodResponse } from "nestjs-zod";

import { QueryDto, ResponseDto, ValidationPipe } from "../../common/validation.js";
import { SpecialOrdersService } from "../orders/special-orders.service.js";

class AdminSpecialOrderListQuery extends QueryDto("admin.specialOrders.list") {}
class AdminSpecialOrderListResponse extends ResponseDto("admin.specialOrders.list") {}
class AdminSpecialOrderResponse extends ResponseDto("admin.specialOrders.update") {}

/** Admin special-order routes (ADMIN only, ContractAuthGuard); the domain lives in OrdersModule. */
@Controller("admin/special-orders")
export class AdminSpecialOrdersController {
  constructor(private readonly specialOrders: SpecialOrdersService) {}

  @Get()
  @ZodResponse({ type: AdminSpecialOrderListResponse })
  list(@Query() query: AdminSpecialOrderListQuery) {
    return this.specialOrders.adminList(query);
  }

  /** Answer a request: available (a catalog book by ISBN), unavailable (a reason), or reopen. */
  @Patch(":id")
  @ZodResponse({ type: AdminSpecialOrderResponse })
  answer(
    @Param("id") id: string,
    // A union (one shape per answer) can't be a DTO class: same pipe, the contract's schema.
    @Body(new ValidationPipe(contract["admin.specialOrders.update"].body))
    body: UpdateSpecialOrderInput,
  ) {
    return this.specialOrders.answer(id, body);
  }
}
