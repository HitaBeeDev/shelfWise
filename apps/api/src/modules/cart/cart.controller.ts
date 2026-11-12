import { Controller, Get, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { ResponseDto } from "../../common/validation.js";
import { AppConfig } from "../../config/config.module.js";
import { type CartOwner, CartService } from "./cart.service.js";
import {
  GUEST_CART_COOKIE,
  GUEST_CART_COOKIE_PATH,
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
    const owner = await this.ownerOf(req, res);
    const { cart, issuedToken } = await this.carts.get(owner);
    this.sendGuestCookie(res, owner, issuedToken);
    return cart;
  }

  /**
   * The signed-in user, else the guest from the cookie. A signed-in request that still
   * carries a valid guest cookie merges that guest cart into the user's first (merge on
   * login), then clears the cookie: this catches every way of signing in, OAuth included,
   * even before Phase 10's login calls `mergeGuestCart()` itself.
   */
  private async ownerOf(req: Request, res: Response): Promise<CartOwner> {
    const user = requestUser(req);
    const cookie = readCookie(req.headers.cookie, GUEST_CART_COOKIE);
    const token = verifyGuestCookie(cookie, this.config.env.COOKIE_SECRET);
    if (!user) return { kind: "guest", token };
    if (cookie !== undefined) {
      if (token) await this.carts.mergeGuestCart(user.id, token);
      res.clearCookie(GUEST_CART_COOKIE, { path: GUEST_CART_COOKIE_PATH });
    }
    return { kind: "user", userId: user.id };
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
