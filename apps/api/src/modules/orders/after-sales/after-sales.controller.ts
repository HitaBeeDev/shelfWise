import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  StreamableFile,
} from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { signedInUser } from "../../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../../common/validation.js";
import { BuyAgainService } from "./order-changes/buy-again.service.js";
import { DeliveryChangeService } from "./order-changes/delivery-change.service.js";
import { OrderCancellationService } from "./order-changes/order-cancellation.service.js";
import { ReturnsService } from "./returns/returns.service.js";

class CancelBody extends BodyDto("orders.cancel") {}
class CancelResponse extends ResponseDto("orders.cancel") {}
class DeliveryBody extends BodyDto("orders.updateDelivery") {}
class DeliveryResponse extends ResponseDto("orders.updateDelivery") {}
class BuyAgainResponse extends ResponseDto("orders.buyAgain") {}
class ReturnsResponse extends ResponseDto("orders.returns") {}
class ReturnBody extends BodyDto("orders.returnCreate") {}
class ReturnResponse extends ResponseDto("orders.returnCreate") {}

const user = (req: Request) => signedInUser(req);

@Controller("orders")
export class AfterSalesController {
  constructor(
    private readonly cancellations: OrderCancellationService,
    private readonly deliveryChanges: DeliveryChangeService,
    private readonly buyAgainService: BuyAgainService,
    private readonly returns: ReturnsService,
  ) {}

  @Post(":number/cancel")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: CancelResponse })
  cancel(@Req() req: Request, @Param("number") number: string, @Body() body: CancelBody) {
    return this.cancellations.cancel(user(req), number, body.itemId);
  }

  @Patch(":number/delivery")
  @ZodResponse({ type: DeliveryResponse })
  delivery(@Req() req: Request, @Param("number") number: string, @Body() body: DeliveryBody) {
    return this.deliveryChanges.updateDelivery(user(req), number, body);
  }

  @Post(":number/buy-again")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: BuyAgainResponse })
  buyAgain(@Req() req: Request, @Param("number") number: string) {
    return this.buyAgainService.buyAgain(user(req), number);
  }

  @Get(":number/returns")
  @ZodResponse({ type: ReturnsResponse })
  listReturns(@Req() req: Request, @Param("number") number: string) {
    return this.returns.list(user(req), number);
  }

  @Post(":number/returns")
  @ZodResponse({ type: ReturnResponse, status: HttpStatus.CREATED })
  createReturn(@Req() req: Request, @Param("number") number: string, @Body() body: ReturnBody) {
    return this.returns.create(user(req), number, body);
  }

  @Get(":number/returns/:id/label")
  async label(@Req() req: Request, @Param("number") number: string, @Param("id") id: string) {
    const { filename, pdf } = await this.returns.label(user(req), number, id);
    return new StreamableFile(pdf, {
      type: "application/pdf",
      disposition: `attachment; filename="${filename}"`,
      length: pdf.length,
    });
  }
}
