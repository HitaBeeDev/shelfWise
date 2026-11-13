import { Controller, Get, Param, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { ResponseDto } from "../../common/validation.js";
import { CartOwnerResolver } from "../cart/cart-owner.resolver.js";
import { OrderStatusService } from "./order-status.service.js";

class OrderStatusResponse extends ResponseDto("orders.status") {}

/** The customer's orders. `/orders` and `/orders/:number` follow with CHECKLIST 14.4. */
@Controller("orders")
export class OrdersController {
  constructor(
    private readonly statuses: OrderStatusService,
    private readonly owners: CartOwnerResolver,
  ) {}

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
