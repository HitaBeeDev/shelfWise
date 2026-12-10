import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, QueryDto, ResponseDto } from "../../../common/validation.js";
import { CartOwnerResolver } from "../../cart/cart-owner.resolver.js";
import { PlacesService } from "../places.service.js";
import { CheckoutService } from "./checkout.service.js";
import { CheckoutQuoteService } from "./checkout-quote.service.js";

class CheckoutBody extends BodyDto("checkout.create") {}
class CheckoutResponse extends ResponseDto("checkout.create") {}
class QuoteBody extends BodyDto("checkout.quote") {}
class QuoteResponse extends ResponseDto("checkout.quote") {}
class PlacesQueryDto extends QueryDto("checkout.places") {}
class PlacesResponse extends ResponseDto("checkout.places") {}

@Controller("checkout")
export class CheckoutController {
  constructor(
    private readonly checkout: CheckoutService,
    private readonly quotes: CheckoutQuoteService,
    private readonly owners: CartOwnerResolver,
    private readonly places: PlacesService,
  ) {}

  @Get("places")
  @ZodResponse({ type: PlacesResponse })
  townsFor(@Query() query: PlacesQueryDto) {
    return this.places.lookup(query);
  }

  @Post("quote")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: QuoteResponse })
  async quote(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: QuoteBody,
  ) {
    return this.quotes.quote(await this.owners.ownerOf(req, res), body);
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
