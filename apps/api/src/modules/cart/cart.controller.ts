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
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, ResponseDto } from "../../common/validation.js";
import { type CartOwner, type CartResult, CartService } from "./cart.service.js";
import { CartOwnerResolver } from "./cart-owner.resolver.js";

class CartResponse extends ResponseDto("cart.get") {}
class AddItemBody extends BodyDto("cart.addItem") {}
class UpdateItemBody extends BodyDto("cart.updateItem") {}

/**
 * `/cart` for guests and signed-in users alike (`auth: "optional"`). The owner comes from
 * `req.user` once Phase 10 sets it, else from the signed guest cookie.
 */
@Controller("cart")
export class CartController {
  constructor(
    private readonly carts: CartService,
    private readonly owners: CartOwnerResolver,
  ) {}

  @Get()
  @ZodResponse({ type: CartResponse })
  async get(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const owner = await this.owners.ownerOf(req, res);
    return this.respond(res, owner, await this.carts.get(owner));
  }

  @Post("items")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: CartResponse })
  async addItem(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: AddItemBody,
  ) {
    const owner = await this.owners.ownerOf(req, res);
    return this.respond(res, owner, await this.carts.addItem(owner, body));
  }

  @Patch("items/:itemId")
  @ZodResponse({ type: CartResponse })
  async updateItem(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param("itemId") itemId: string,
    @Body() body: UpdateItemBody,
  ) {
    const owner = await this.owners.ownerOf(req, res);
    return this.respond(res, owner, await this.carts.updateItem(owner, itemId, body));
  }

  @Delete("items/:itemId")
  @ZodResponse({ type: CartResponse })
  async removeItem(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param("itemId") itemId: string,
  ) {
    const owner = await this.owners.ownerOf(req, res);
    return this.respond(res, owner, await this.carts.removeItem(owner, itemId));
  }

  /** Signed-in only (`auth: "user"`): the wishlist belongs to an account. */
  @Post("items/:itemId/move-to-wishlist")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: CartResponse })
  async moveToWishlist(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param("itemId") itemId: string,
  ) {
    const owner = await this.owners.ownerOf(req, res);
    if (owner.kind !== "user") throw new UnauthorizedException("Sign in to use your wishlist.");
    return this.respond(res, owner, await this.carts.moveToWishlist(owner.userId, itemId));
  }

  private respond(res: Response, owner: CartOwner, { cart, issuedToken }: CartResult) {
    this.owners.sendGuestCookie(res, owner, issuedToken);
    return cart;
  }
}
