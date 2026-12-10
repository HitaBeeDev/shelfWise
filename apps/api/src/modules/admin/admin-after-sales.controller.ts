import { Body, Controller, Get, Param, Patch } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, ResponseDto } from "../../common/validation.js";
import { AdminSupportService } from "../orders/after-sales/admin-support.service.js";
import { AdminReturnsService } from "../orders/after-sales/returns/admin-returns.service.js";

class ReturnsResponse extends ResponseDto("admin.returns.list") {}
class ReturnUpdateBody extends BodyDto("admin.returns.update") {}
class ReturnUpdateResponse extends ResponseDto("admin.returns.update") {}
class SupportListResponse extends ResponseDto("admin.support.list") {}
class AnswerBody extends BodyDto("admin.support.answer") {}
class AnswerResponse extends ResponseDto("admin.support.answer") {}

@Controller("admin")
export class AdminAfterSalesController {
  constructor(
    private readonly returns: AdminReturnsService,
    private readonly support: AdminSupportService,
  ) {}

  @Get("returns")
  @ZodResponse({ type: ReturnsResponse })
  listReturns() {
    return this.returns.list();
  }

  @Patch("returns/:id")
  @ZodResponse({ type: ReturnUpdateResponse })
  updateReturn(@Param("id") id: string, @Body() body: ReturnUpdateBody) {
    return this.returns.update(id, body.status);
  }

  @Get("support")
  @ZodResponse({ type: SupportListResponse })
  listSupport() {
    return this.support.list();
  }

  @Patch("support/:id")
  @ZodResponse({ type: AnswerResponse })
  answer(@Param("id") id: string, @Body() body: AnswerBody) {
    return this.support.answer(id, body.answer, body.close);
  }
}
