import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { ResponseDto } from "../../common/validation.js";
import { BackInStockSubscriptions } from "./back-in-stock/back-in-stock-subscriptions.service.js";

class NotifyMeStatusResponse extends ResponseDto("books.notifyMeStatus") {}

@Controller("books/:slug/notify-me")
export class BackInStockController {
  constructor(private readonly backInStock: BackInStockSubscriptions) {}

  @Get()
  @ZodResponse({ type: NotifyMeStatusResponse })
  status(@Req() req: Request, @Param("slug") slug: string) {
    return this.backInStock.status(requestUser(req), slug);
  }

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  subscribe(@Req() req: Request, @Param("slug") slug: string) {
    return this.backInStock.subscribe(requestUser(req), slug);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  cancel(@Req() req: Request, @Param("slug") slug: string) {
    return this.backInStock.cancel(requestUser(req), slug);
  }
}
