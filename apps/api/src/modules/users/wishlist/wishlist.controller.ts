import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";

import { signedInUser } from "../../../common/request-user.js";
import { BodyDto } from "../../../common/validation.js";
import { WishlistService } from "./wishlist.service.js";

class WishlistAddBody extends BodyDto("account.wishlistAdd") {}

/** The heart: one tap on, one tap off. */
@Controller("account/wishlist")
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  add(@Req() req: Request, @Body() body: WishlistAddBody) {
    return this.wishlist.add(signedInUser(req).id, body.productId, body.anyFormat);
  }

  @Delete(":productId")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() req: Request, @Param("productId") productId: string) {
    return this.wishlist.remove(signedInUser(req).id, productId);
  }
}
