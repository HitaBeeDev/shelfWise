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

import { requestUser } from "../../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../../common/validation.js";
import { GiftCardsService } from "./gift-cards.service.js";

class PurchaseBody extends BodyDto("giftCards.purchase") {}
class PurchaseResponse extends ResponseDto("giftCards.purchase") {}
class BalanceBody extends BodyDto("giftCards.balance") {}
class BalanceResponse extends ResponseDto("giftCards.balance") {}
class WalletResponse extends ResponseDto("giftCards.wallet") {}
class AddBody extends BodyDto("giftCards.addToWallet") {}
class AddResponse extends ResponseDto("giftCards.addToWallet") {}

const userId = (req: Request) => requestUser(req)!.id;

/**
 * ★ Gift cards (CHECKLIST 25.8). Buying is open to guests; the balance check is public and
 * rate-limited like a login (codes must not be guessable by trying); the wallet is the
 * signed-in user's own.
 */
@Controller("gift-cards")
export class GiftCardsController {
  constructor(private readonly giftCards: GiftCardsService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: PurchaseResponse })
  purchase(@Req() req: Request, @Body() body: PurchaseBody) {
    return this.giftCards.purchase(requestUser(req), body);
  }

  @Post("balance")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: BalanceResponse })
  balance(@Body() body: BalanceBody) {
    return this.giftCards.balance(body.code);
  }

  @Get("wallet")
  @ZodResponse({ type: WalletResponse })
  wallet(@Req() req: Request) {
    return this.giftCards.wallet(userId(req));
  }

  @Post("wallet")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: AddResponse })
  add(@Req() req: Request, @Body() body: AddBody) {
    return this.giftCards.addToWallet(userId(req), body.code);
  }

  @Delete("wallet/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() req: Request, @Param("id") id: string) {
    return this.giftCards.removeFromWallet(userId(req), id);
  }
}
