import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { QueryDto, ResponseDto } from "../../common/validation.js";
import { CartOwnerResolver } from "../cart/cart-owner.resolver.js";
import { OrderPaymentService } from "./order-payment.service.js";
import { OrderStatusService } from "./order-status.service.js";
import { OrdersService } from "./orders.service.js";

class OrderListQuery extends QueryDto("orders.list") {}
class OrderListResponse extends ResponseDto("orders.list") {}
class OrderResponse extends ResponseDto("orders.get") {}
class OrderStatusResponse extends ResponseDto("orders.status") {}
class PayResponse extends ResponseDto("orders.pay") {}
class InvoiceQuery extends QueryDto("orders.invoice") {}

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
    private readonly payments: OrderPaymentService,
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

  /** ★ Retry / change the payment of a PENDING order (CHECKLIST 25.8). */
  @Post(":number/payment")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: PayResponse })
  async pay(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param("number") number: string,
  ) {
    return this.payments.resume(await this.owners.ownerOf(req, res), number);
  }

  /** ★ The invoice PDF (CHECKLIST 25.8): owner, admin, or the email's signed link. */
  @Get(":number/invoice")
  async invoice(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param("number") number: string,
    @Query() query: InvoiceQuery,
  ): Promise<StreamableFile> {
    const owner = await this.owners.ownerOf(req, res);
    const { filename, pdf } = await this.payments.invoice(
      owner,
      requestUser(req)?.role === "ADMIN",
      number,
      query.token,
    );
    return new StreamableFile(pdf, {
      type: "application/pdf",
      disposition: `attachment; filename="${filename}"`,
      length: pdf.length,
    });
  }
}
