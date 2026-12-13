import { Injectable } from "@nestjs/common";
import type { Request, Response } from "express";

import { requestUser } from "../../common/request-user.js";
import { AppConfig } from "../../config/config.module.js";
import type { CartOwner } from "./cart-row.js";
import { GuestCartMerger } from "./guest-cart-merge.service.js";
import {
  GUEST_CART_COOKIE,
  GUEST_CART_COOKIE_PATH,
  guestCookieOptions,
  readCookie,
  signGuestToken,
  verifyGuestCookie,
} from "./guest-cookie.js";

/**
 * One place, so checkout can never read a different cart than the cart page shows.
 */
@Injectable()
export class CartOwnerResolver {
  constructor(
    private readonly guestCarts: GuestCartMerger,
    private readonly config: AppConfig,
  ) {}

  /**
   * A signed-in request still carrying a guest cookie merges that cart first, which catches
   * every way of signing in, OAuth included.
   */
  async ownerOf(req: Request, res: Response): Promise<CartOwner> {
    const user = requestUser(req);
    const cookie = readCookie(req.headers.cookie, GUEST_CART_COOKIE);
    const token = verifyGuestCookie(cookie, this.config.env.COOKIE_SECRET);
    if (!user) return { kind: "guest", token };
    if (cookie !== undefined) {
      if (token) await this.guestCarts.merge(user.id, token);
      res.clearCookie(GUEST_CART_COOKIE, { path: GUEST_CART_COOKIE_PATH });
    }
    return { kind: "user", userId: user.id, demo: user.demo };
  }

  /**
   * Re-sent on every response, restarting its 30-day lifetime while the cart is in use.
   */
  sendGuestCookie(res: Response, owner: CartOwner, issuedToken: string | null): void {
    const token = issuedToken ?? (owner.kind === "guest" ? owner.token : null);
    if (!token) return;
    res.cookie(
      GUEST_CART_COOKIE,
      signGuestToken(token, this.config.env.COOKIE_SECRET),
      guestCookieOptions(this.config.env.NODE_ENV === "production"),
    );
  }
}
