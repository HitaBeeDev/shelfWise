import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, ResponseDto } from "../../common/validation.js";
import { CartOwnerResolver } from "../cart/cart-owner.resolver.js";
import { CheckoutService } from "./checkout.service.js";

class CheckoutBody extends BodyDto("checkout.create") {}
class CheckoutResponse extends ResponseDto("checkout.create") {}

/** `POST /checkout`, for guests and signed-in users (`auth: "optional"`). */
@Controller("checkout")
export class CheckoutController {
  constructor(
    private readonly checkout: CheckoutService,
    private readonly owners: CartOwnerResolver,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ZodResponse({ type: CheckoutResponse, status: 201 })
  async create(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: CheckoutBody,
  ) {
    const owner = await this.owners.ownerOf(req, res);
    return this.checkout.create(owner, body);
  }
}
