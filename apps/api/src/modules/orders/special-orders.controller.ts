import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { SpecialOrdersService } from "./special-orders.service.js";

class SpecialOrderListResponse extends ResponseDto("specialOrders.list") {}
class SpecialOrderBody extends BodyDto("specialOrders.create") {}
class SpecialOrderResponse extends ResponseDto("specialOrders.create") {}

/** The customer's special orders (CHECKLIST 25.1): signed-in only (401 otherwise). */
@Controller("special-orders")
export class SpecialOrdersController {
  constructor(private readonly specialOrders: SpecialOrdersService) {}

  @Get()
  @ZodResponse({ type: SpecialOrderListResponse })
  list(@Req() req: Request) {
    return this.specialOrders.list(requestUser(req));
  }

  @Post()
  @ZodResponse({ type: SpecialOrderResponse, status: HttpStatus.CREATED })
  create(@Req() req: Request, @Body() body: SpecialOrderBody) {
    return this.specialOrders.create(requestUser(req), body);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() req: Request, @Param("id") id: string) {
    return this.specialOrders.remove(requestUser(req), id);
  }
}
