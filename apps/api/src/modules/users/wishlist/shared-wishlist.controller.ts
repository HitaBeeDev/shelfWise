import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../../common/request-user.js";
import { OperationId } from "../../../common/swagger.js";
import { BodyDto, ResponseDto } from "../../../common/validation.js";
import { GiftClaimsService } from "./gift-claims.service.js";
import { SharedWishlists } from "./shared-wishlist.service.js";

class SharedWishlistResponse extends ResponseDto("wishlists.shared") {}
class GiftClaimsResponse extends ResponseDto("wishlists.claims") {}
class GiftClaimBody extends BodyDto("wishlists.claim") {}
class GiftClaimResponse extends ResponseDto("wishlists.claim") {}
class GiftReleaseBody extends BodyDto("wishlists.releaseClaim") {}

/** Public: the link is the key. The owner is recognised by their token and sees no claims. */
@Controller("wishlists/shared")
export class SharedWishlistController {
  constructor(
    private readonly shared: SharedWishlists,
    private readonly gifts: GiftClaimsService,
  ) {}

  @Get(":token")
  @OperationId("SharedWishlistController_shared")
  @ZodResponse({ type: SharedWishlistResponse })
  list(@Param("token") token: string) {
    return this.shared.byToken(token);
  }

  @Get(":token/claims")
  @ZodResponse({ type: GiftClaimsResponse })
  claims(@Req() req: Request, @Param("token") token: string) {
    return this.gifts.claims(token, requestUser(req)?.id ?? null);
  }

  @Post(":token/claims")
  @ZodResponse({ type: GiftClaimResponse, status: HttpStatus.CREATED })
  claim(@Req() req: Request, @Param("token") token: string, @Body() body: GiftClaimBody) {
    return this.gifts.claim(token, requestUser(req)?.id ?? null, body);
  }

  @Post(":token/claims/:productId/release")
  @HttpCode(HttpStatus.NO_CONTENT)
  release(
    @Param("token") token: string,
    @Param("productId") productId: string,
    @Body() body: GiftReleaseBody,
  ) {
    return this.gifts.release(token, productId, body.claimToken);
  }
}
