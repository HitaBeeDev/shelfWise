import { Injectable } from "@nestjs/common";
import type { Cart, CartItem } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";
import { hashGuestToken, newGuestToken } from "./guest-cookie.js";

/**
 * Whose cart a request means (CHECKLIST 13): the signed-in user's, else the guest's from
 * the verified cookie token (null when there is no valid cookie yet).
 */
export type CartOwner = { kind: "user"; userId: string } | { kind: "guest"; token: string | null };

const cartSelect = {
  id: true,
  items: {
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      quantity: true,
      product: { select: { ...summarySelect, isActive: true } },
    },
  },
} satisfies Prisma.CartSelect;

type CartRow = Prisma.CartGetPayload<{ select: typeof cartSelect }>;

export interface ResolvedCart {
  cart: CartRow;
  /** Set when a new guest cart was created: the controller sends it as the cookie. */
  issuedToken: string | null;
}

/**
 * ★ The server cart is the source of truth (CHECKLIST 13). A signed-in user has exactly
 * one cart (`carts.user_id` is unique), found or created on first use, on any device. A
 * guest's cart is found by the SHA-256 of the cookie token; no or unknown token (e.g. a
 * cart deleted after 30 days unused) starts a new guest cart with a new token, never
 * reusing a token the client sent. The client never holds cart contents or prices.
 */
@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(owner: CartOwner): Promise<ResolvedCart> {
    if (owner.kind === "user") {
      // upsert: two first requests at once still end with one cart (user_id is unique).
      const cart = await this.prisma.cart.upsert({
        where: { userId: owner.userId },
        create: { userId: owner.userId },
        update: {},
        select: cartSelect,
      });
      return { cart, issuedToken: null };
    }
    if (owner.token) {
      const cart = await this.prisma.cart.findUnique({
        where: { guestTokenHash: hashGuestToken(owner.token) },
        select: cartSelect,
      });
      if (cart) return { cart, issuedToken: null };
    }
    const token = newGuestToken();
    const cart = await this.prisma.cart.create({
      data: { guestTokenHash: hashGuestToken(token) },
      select: cartSelect,
    });
    return { cart, issuedToken: token };
  }

  /** `GET /cart`: the owner's cart with current prices. */
  async get(owner: CartOwner): Promise<{ cart: Cart; issuedToken: string | null }> {
    const { cart, issuedToken } = await this.resolve(owner);
    return { cart: await this.toCart(cart), issuedToken };
  }

  /**
   * The contract's Cart, priced now. A sold-out or deactivated book stays in the cart,
   * flagged OUT_OF_STOCK and not counted; a quantity above the stock left is lowered in
   * the database and flagged QUANTITY_REDUCED for this response.
   */
  private async toCart(cart: CartRow): Promise<Cart> {
    const reduced: { id: string; quantity: number }[] = [];
    const items = cart.items.map(({ id, quantity, product }): CartItem => {
      const { isActive, ...summaryRow } = product;
      const soldOut = !isActive || product.stock <= 0;
      let notice: CartItem["notice"] = soldOut ? "OUT_OF_STOCK" : null;
      if (!soldOut && quantity > product.stock) {
        quantity = product.stock;
        reduced.push({ id, quantity });
        notice = "QUANTITY_REDUCED";
      }
      return {
        id,
        product: toSummary(summaryRow),
        quantity,
        unitPriceCents: product.priceCents,
        lineTotalCents: soldOut ? 0 : product.priceCents * quantity,
        notice,
        previousUnitPriceCents: null,
      };
    });
    if (reduced.length > 0) {
      await this.prisma.$transaction(
        reduced.map(({ id, quantity }) =>
          this.prisma.cartItem.update({ where: { id }, data: { quantity }, select: { id: true } }),
        ),
      );
    }
    return {
      id: cart.id,
      items,
      itemCount: items.reduce((n, i) => n + (i.notice === "OUT_OF_STOCK" ? 0 : i.quantity), 0),
      subtotalCents: items.reduce((sum, i) => sum + i.lineTotalCents, 0),
    };
  }
}
