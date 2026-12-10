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

import { signedInUser } from "../../../common/request-user.js";
import { OperationId } from "../../../common/swagger.js";
import { BodyDto, ResponseDto } from "../../../common/validation.js";
import { WishlistItems } from "./wishlist-items.service.js";
import { WishlistLists } from "./wishlist-lists.service.js";

class WishlistsResponse extends ResponseDto("account.wishlists") {}
class WishlistCreateBody extends BodyDto("account.wishlistCreate") {}
class WishlistCreateResponse extends ResponseDto("account.wishlistCreate") {}
class WishlistUpdateBody extends BodyDto("account.wishlistUpdate") {}
class WishlistUpdateResponse extends ResponseDto("account.wishlistUpdate") {}
class WishlistItemAddBody extends BodyDto("account.wishlistItemAdd") {}
class WishlistItemUpdateBody extends BodyDto("account.wishlistItemUpdate") {}

const userId = (req: Request) => signedInUser(req).id;

@Controller("account/wishlists")
export class WishlistsController {
  constructor(
    private readonly lists: WishlistLists,
    private readonly items: WishlistItems,
  ) {}

  @Get()
  @OperationId("WishlistsController_lists")
  @ZodResponse({ type: WishlistsResponse })
  all(@Req() req: Request) {
    return this.lists.lists(userId(req));
  }

  @Post()
  @ZodResponse({ type: WishlistCreateResponse, status: HttpStatus.CREATED })
  create(@Req() req: Request, @Body() body: WishlistCreateBody) {
    return this.lists.create(userId(req), body.name);
  }

  @Patch(":listId")
  @ZodResponse({ type: WishlistUpdateResponse })
  update(@Req() req: Request, @Param("listId") listId: string, @Body() body: WishlistUpdateBody) {
    return this.lists.update(userId(req), listId, body);
  }

  @Delete(":listId")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Req() req: Request, @Param("listId") listId: string) {
    return this.lists.delete(userId(req), listId);
  }

  @Post(":listId/items")
  @HttpCode(HttpStatus.NO_CONTENT)
  addItem(@Req() req: Request, @Param("listId") listId: string, @Body() body: WishlistItemAddBody) {
    return this.items.add(userId(req), listId, body);
  }

  @Patch(":listId/items/:productId")
  @HttpCode(HttpStatus.NO_CONTENT)
  updateItem(
    @Req() req: Request,
    @Param("listId") listId: string,
    @Param("productId") productId: string,
    @Body() body: WishlistItemUpdateBody,
  ) {
    return this.items.update(userId(req), listId, productId, body);
  }

  @Delete(":listId/items/:productId")
  @HttpCode(HttpStatus.NO_CONTENT)
  removeItem(
    @Req() req: Request,
    @Param("listId") listId: string,
    @Param("productId") productId: string,
  ) {
    return this.items.remove(userId(req), listId, productId);
  }
}
