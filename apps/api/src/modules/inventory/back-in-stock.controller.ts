import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { ResponseDto } from "../../common/validation.js";
import { BackInStockService } from "./back-in-stock.service.js";

class NotifyMeStatusResponse extends ResponseDto("books.notifyMeStatus") {}

/**
 * `books.notifyMeStatus`, `books.notifyMe` / `books.cancelNotifyMe` (CHECKLIST 15): signed-in customers only
 * (401 otherwise; `req.user` comes with Phase 10's JwtAuthGuard).
 */
@Controller("books/:slug/notify-me")
export class BackInStockController {
  constructor(private readonly backInStock: BackInStockService) {}

  /** For the book page's button: already asked or not. Any book, sold out or not. */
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
