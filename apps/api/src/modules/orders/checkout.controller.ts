import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, QueryDto, ResponseDto } from "../../common/validation.js";
import { CartOwnerResolver } from "../cart/cart-owner.resolver.js";
import { CheckoutService } from "./checkout.service.js";
import { PlacesService } from "./places.service.js";

class CheckoutBody extends BodyDto("checkout.create") {}
class CheckoutResponse extends ResponseDto("checkout.create") {}
class QuoteBody extends BodyDto("checkout.quote") {}
class QuoteResponse extends ResponseDto("checkout.quote") {}
class PlacesQueryDto extends QueryDto("checkout.places") {}
class PlacesResponse extends ResponseDto("checkout.places") {}

/**
 * `POST /checkout`, for guests and signed-in users (`auth: "optional"`), and the postal
 * code suggestions for its address fields (CHECKLIST 25.7).
 */
@Controller("checkout")
export class CheckoutController {
  constructor(
    private readonly checkout: CheckoutService,
    private readonly owners: CartOwnerResolver,
    private readonly places: PlacesService,
  ) {}

  /** `GET /checkout/places`: the towns of a postal code (public; suggestions only). */
  @Get("places")
  @ZodResponse({ type: PlacesResponse })
  townsFor(@Query() query: PlacesQueryDto) {
    return this.places.lookup(query);
  }

  /** `POST /checkout/quote`: the summary with promo code, gift cards, store credit (25.8). */
  @Post("quote")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: QuoteResponse })
  async quote(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: QuoteBody,
  ) {
    return this.checkout.quote(await this.owners.ownerOf(req, res), body);
  }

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
