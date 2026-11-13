import { Controller, Get, Param, Query, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { QueryDto, ResponseDto } from "../../common/validation.js";
import { CartOwnerResolver } from "../cart/cart-owner.resolver.js";
import { OrderStatusService } from "./order-status.service.js";
import { OrdersService } from "./orders.service.js";

class OrderListQuery extends QueryDto("orders.list") {}
class OrderListResponse extends ResponseDto("orders.list") {}
class OrderResponse extends ResponseDto("orders.get") {}
class OrderStatusResponse extends ResponseDto("orders.status") {}

/**
 * The customer's orders. `/orders` and `/orders/:number` need a signed-in user (401
 * without; `req.user` is set by Phase 10's JwtAuthGuard), `/orders/:number/status` also
 * answers the guest whose cart placed the order.
 */
@Controller("orders")
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly statuses: OrderStatusService,
    private readonly owners: CartOwnerResolver,
  ) {}

  @Get()
  @ZodResponse({ type: OrderListResponse })
  list(@Req() req: Request, @Query() query: OrderListQuery) {
    return this.orders.list(requestUser(req), query);
  }

  @Get(":number")
  @ZodResponse({ type: OrderResponse })
  get(@Req() req: Request, @Param("number") number: string) {
    return this.orders.get(requestUser(req), number);
  }

  @Get(":number/status")
  @ZodResponse({ type: OrderStatusResponse })
  async status(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param("number") number: string,
  ) {
    return this.statuses.status(await this.owners.ownerOf(req, res), number);
  }
}
