import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { WishlistService } from "./wishlist.service.js";

class WishlistsResponse extends ResponseDto("account.wishlists") {}
class WishlistAddBody extends BodyDto("account.wishlistAdd") {}
class WishlistCreateBody extends BodyDto("account.wishlistCreate") {}
class WishlistCreateResponse extends ResponseDto("account.wishlistCreate") {}
class WishlistUpdateBody extends BodyDto("account.wishlistUpdate") {}
class WishlistUpdateResponse extends ResponseDto("account.wishlistUpdate") {}
class WishlistItemAddBody extends BodyDto("account.wishlistItemAdd") {}
class WishlistItemUpdateBody extends BodyDto("account.wishlistItemUpdate") {}
class SharedWishlistResponse extends ResponseDto("wishlists.shared") {}

const userId = (req: Request) => requestUser(req)!.id;

/** The heart on book cards (CHECKLIST 25.3, 25.6): the main list. Signed-in only. */
@Controller("account/wishlist")
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  add(@Req() req: Request, @Body() body: WishlistAddBody) {
    return this.wishlist.add(userId(req), body.productId, body.anyFormat);
  }

  @Delete(":productId")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() req: Request, @Param("productId") productId: string) {
    return this.wishlist.remove(userId(req), productId);
  }
}

/** The reader's wishlists (CHECKLIST 25.6): lists, entries, notes, moving, sharing. */
@Controller("account/wishlists")
export class WishlistsController {
  constructor(private readonly wishlist: WishlistService) {}

  @Get()
  @ZodResponse({ type: WishlistsResponse })
  lists(@Req() req: Request) {
    return this.wishlist.lists(userId(req));
  }

  @Post()
  @ZodResponse({ type: WishlistCreateResponse, status: HttpStatus.CREATED })
  create(@Req() req: Request, @Body() body: WishlistCreateBody) {
    return this.wishlist.create(userId(req), body.name);
  }

  @Patch(":listId")
  @ZodResponse({ type: WishlistUpdateResponse })
  update(@Req() req: Request, @Param("listId") listId: string, @Body() body: WishlistUpdateBody) {
    return this.wishlist.update(userId(req), listId, body);
  }

  @Delete(":listId")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Req() req: Request, @Param("listId") listId: string) {
    return this.wishlist.delete(userId(req), listId);
  }

  @Post(":listId/items")
  @HttpCode(HttpStatus.NO_CONTENT)
  addItem(@Req() req: Request, @Param("listId") listId: string, @Body() body: WishlistItemAddBody) {
    return this.wishlist.addItem(userId(req), listId, body);
  }

  @Patch(":listId/items/:productId")
  @HttpCode(HttpStatus.NO_CONTENT)
  updateItem(
    @Req() req: Request,
    @Param("listId") listId: string,
    @Param("productId") productId: string,
    @Body() body: WishlistItemUpdateBody,
  ) {
    return this.wishlist.updateItem(userId(req), listId, productId, body);
  }

  @Delete(":listId/items/:productId")
  @HttpCode(HttpStatus.NO_CONTENT)
  removeItem(
    @Req() req: Request,
    @Param("listId") listId: string,
    @Param("productId") productId: string,
  ) {
    return this.wishlist.removeItem(userId(req), listId, productId);
  }
}

/** `wishlists.shared`: a list its owner shared, for anyone with the link (public). */
@Controller("wishlists/shared")
export class SharedWishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Get(":token")
  @ZodResponse({ type: SharedWishlistResponse })
  shared(@Param("token") token: string) {
    return this.wishlist.shared(token);
  }
}
