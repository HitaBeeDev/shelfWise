import { Body, Controller, Get, Param, Patch } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, ResponseDto } from "../../common/validation.js";
import { ReturnsService } from "../orders/after-sales/returns.service.js";
import { SupportService } from "../orders/after-sales/support.service.js";

class ReturnsResponse extends ResponseDto("admin.returns.list") {}
class ReturnUpdateBody extends BodyDto("admin.returns.update") {}
class ReturnUpdateResponse extends ResponseDto("admin.returns.update") {}
class SupportListResponse extends ResponseDto("admin.support.list") {}
class AnswerBody extends BodyDto("admin.support.answer") {}
class AnswerResponse extends ResponseDto("admin.support.answer") {}

/** ★ Returns and support for staff (CHECKLIST 25.9 / 25.14); role ADMIN (contract guard). */
@Controller("admin")
export class AdminAfterSalesController {
  constructor(
    private readonly returns: ReturnsService,
    private readonly support: SupportService,
  ) {}

  @Get("returns")
  @ZodResponse({ type: ReturnsResponse })
  listReturns() {
    return this.returns.adminList();
  }

  @Patch("returns/:id")
  @ZodResponse({ type: ReturnUpdateResponse })
  updateReturn(@Param("id") id: string, @Body() body: ReturnUpdateBody) {
    return this.returns.adminUpdate(id, body.status);
  }

  @Get("support")
  @ZodResponse({ type: SupportListResponse })
  listSupport() {
    return this.support.adminList();
  }

  @Patch("support/:id")
  @ZodResponse({ type: AnswerResponse })
  answer(@Param("id") id: string, @Body() body: AnswerBody) {
    return this.support.answer(id, body.answer, body.close);
  }
}
