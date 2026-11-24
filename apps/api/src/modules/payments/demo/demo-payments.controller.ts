import { Body, Controller, HttpCode, HttpStatus, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../../common/validation.js";
import { DemoPaymentsService } from "./demo-payments.service.js";

class ConfirmBody extends BodyDto("payments.demoConfirm") {}
class ConfirmResponse extends ResponseDto("payments.demoConfirm") {}

/** ★ The demo provider's confirm call (CHECKLIST 25.8): guests and signed-in users. */
@Controller("payments/demo")
export class DemoPaymentsController {
  constructor(private readonly payments: DemoPaymentsService) {}

  @Post("confirm")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: ConfirmResponse })
  confirm(@Req() req: Request, @Body() body: ConfirmBody) {
    return this.payments.confirm(requestUser(req), body);
  }
}
