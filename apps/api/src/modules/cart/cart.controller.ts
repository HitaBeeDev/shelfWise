import { Controller, Get, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { ResponseDto } from "../../common/validation.js";
import { AppConfig } from "../../config/config.module.js";
import { type CartOwner, CartService } from "./cart.service.js";
import {
  GUEST_CART_COOKIE,
  guestCookieOptions,
  readCookie,
  signGuestToken,
  verifyGuestCookie,
} from "./guest-cookie.js";

class CartResponse extends ResponseDto("cart.get") {}

/**
 * `/cart` for guests and signed-in users alike (`auth: "optional"`). The owner comes from
 * `req.user` once Phase 10 sets it, else from the signed guest cookie.
 */
@Controller("cart")
export class CartController {
  constructor(
    private readonly carts: CartService,
    private readonly config: AppConfig,
  ) {}

  @Get()
  @ZodResponse({ type: CartResponse })
  async get(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const owner = this.ownerOf(req);
    const { cart, issuedToken } = await this.carts.get(owner);
    this.sendGuestCookie(res, owner, issuedToken);
    return cart;
  }

  private ownerOf(req: Request): CartOwner {
    const user = requestUser(req);
    if (user) return { kind: "user", userId: user.id };
    const cookie = readCookie(req.headers.cookie, GUEST_CART_COOKIE);
    return { kind: "guest", token: verifyGuestCookie(cookie, this.config.env.COOKIE_SECRET) };
  }

  /**
   * Guests get the cookie on every cart response: a new token when one was issued, else
   * the same one again, which restarts its 30-day lifetime while the cart is in use.
   */
  private sendGuestCookie(res: Response, owner: CartOwner, issuedToken: string | null) {
    const token = issuedToken ?? (owner.kind === "guest" ? owner.token : null);
    if (!token) return;
    res.cookie(
      GUEST_CART_COOKIE,
      signGuestToken(token, this.config.env.COOKIE_SECRET),
      guestCookieOptions(this.config.env.NODE_ENV === "production"),
    );
  }
}
