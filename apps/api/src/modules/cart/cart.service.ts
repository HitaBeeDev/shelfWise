import { Injectable } from "@nestjs/common";
import type { Cart, CartItem } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";
import { hashGuestToken, newGuestToken } from "./guest-cookie.js";
import { mergedQuantity } from "./merge.js";

/**
 * Whose cart a request means (CHECKLIST 13): the signed-in user's, else the guest's from
 * the verified cookie token (null when there is no valid cookie yet).
 */
export type CartOwner = { kind: "user"; userId: string } | { kind: "guest"; token: string | null };

/**
 * A guest cart counts as used when it is read, not only when it changes: reading it
 * bumps `updated_at` (what the 30-day cleanup looks at), at most once per this interval
 * so a busy cart page doesn't write on every request.
 */
export const GUEST_CART_TOUCH_INTERVAL_MS = 60 * 60 * 1000;

const cartSelect = {
  id: true,
  updatedAt: true,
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
      if (cart) {
        if (Date.now() - cart.updatedAt.getTime() > GUEST_CART_TOUCH_INTERVAL_MS) {
          await this.prisma.cart.update({
            where: { id: cart.id },
            data: { updatedAt: new Date() },
            select: { id: true },
          });
        }
        return { cart, issuedToken: null };
      }
    }
    const token = newGuestToken();
    const cart = await this.prisma.cart.create({
      data: { guestTokenHash: hashGuestToken(token) },
      select: cartSelect,
    });
    return { cart, issuedToken: token };
  }

  /**
   * ★ Merge on login (CHECKLIST 13): the guest cart's lines join the user's cart (sum
   * quantities, capped by stock; `mergedQuantity()`), then the guest cart is deleted.
   * Called by the cart routes whenever a signed-in request still carries a guest cookie,
   * and by Phase 10's sign-in. Returns false when there was no guest cart (already merged,
   * expired, or never existed).
   *
   * One transaction; the guest cart row is locked first (`FOR UPDATE`), so two requests
   * merging the same cookie at once can't count its books twice: the second waits, then
   * finds the guest cart gone.
   */
  async mergeGuestCart(userId: string, token: string): Promise<boolean> {
    const hash = hashGuestToken(token);
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id::text FROM carts WHERE guest_token_hash = ${hash} FOR UPDATE`;
      const guestId = locked[0]?.id;
      if (!guestId) return false;
      const lineSelect = {
        productId: true,
        quantity: true,
        product: { select: { stock: true, isActive: true } },
      } as const;
      const [guestLines, userCart] = await Promise.all([
        tx.cartItem.findMany({
          where: { cartId: guestId },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: lineSelect,
        }),
        tx.cart.upsert({
          where: { userId },
          create: { userId },
          update: {},
          select: { id: true, items: { select: { productId: true, quantity: true } } },
        }),
      ]);
      const userQuantity = new Map(userCart.items.map((i) => [i.productId, i.quantity]));
      for (const line of guestLines) {
        const quantity = mergedQuantity(
          userQuantity.get(line.productId) ?? null,
          line.quantity,
          line.product.stock,
          line.product.isActive,
        );
        if (quantity === null) continue;
        await tx.cartItem.upsert({
          where: { cartId_productId: { cartId: userCart.id, productId: line.productId } },
          create: { cartId: userCart.id, productId: line.productId, quantity },
          update: { quantity },
          select: { id: true },
        });
      }
      await tx.cart.delete({ where: { id: guestId }, select: { id: true } });
      // Bumps updated_at: the user's cart just changed.
      await tx.cart.update({
        where: { id: userCart.id },
        data: { updatedAt: new Date() },
        select: { id: true },
      });
      return true;
    });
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
