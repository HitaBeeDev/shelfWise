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
import { WishlistService } from "./wishlist.service.js";

class WishlistResponse extends ResponseDto("account.wishlist") {}
class WishlistAddBody extends BodyDto("account.wishlistAdd") {}

/** The reader's wishlist (CHECKLIST 25.6): signed-in only. */
@Controller("account/wishlist")
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Get()
  @ZodResponse({ type: WishlistResponse })
  list(@Req() req: Request) {
    return this.wishlist.list(requestUser(req)!.id);
  }

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  add(@Req() req: Request, @Body() body: WishlistAddBody) {
    return this.wishlist.add(requestUser(req)!.id, body.productId);
  }

  @Delete(":productId")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() req: Request, @Param("productId") productId: string) {
    return this.wishlist.remove(requestUser(req)!.id, productId);
  }
}
