import { Injectable } from "@nestjs/common";
import type { Request, Response } from "express";

import { requestUser } from "../../common/request-user.js";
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

/**
 * Whose cart a request means, for every route that works on a cart (`/cart`, `/checkout`).
 * One place, so checkout can never read a different cart than the cart page shows.
 */
@Injectable()
export class CartOwnerResolver {
  constructor(
    private readonly carts: CartService,
    private readonly config: AppConfig,
  ) {}

  /**
   * The signed-in user, else the guest from the signed cookie. A signed-in request that
   * still carries a valid guest cookie merges that guest cart into the user's first
   * (merge on login), then clears the cookie: this catches every way of signing in,
   * OAuth included, even before Phase 10's login calls `mergeGuestCart()` itself.
   */
  async ownerOf(req: Request, res: Response): Promise<CartOwner> {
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
