import { Injectable } from "@nestjs/common";

import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { type CartOwner, type CartRow, cartSelect, type ResolvedCart } from "./cart-row.js";
import { hashGuestToken, newGuestToken } from "./guest-cookie.js";

/**
 * Reading a guest cart counts as use for the 30-day cleanup, but bumps `updated_at` at most
 * this often so a busy cart page doesn't write on every request.
 */
export const GUEST_CART_TOUCH_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Finds carts and serializes writes to them. The server cart is the source of truth: an
 * unknown guest token starts a new cart with a new token, never reusing one the client sent.
 */
@Injectable()
export class CartStore {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(owner: CartOwner): Promise<ResolvedCart> {
    if (owner.kind === "user") {
      // Two first requests at once still end with one cart.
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

  /** Never creates a cart. */
  async findCartId(owner: CartOwner): Promise<string | null> {
    const where =
      owner.kind === "user"
        ? { userId: owner.userId }
        : owner.token
          ? { guestTokenHash: hashGuestToken(owner.token) }
          : null;
    if (!where) return null;
    const cart = await this.prisma.cart.findUnique({ where, select: { id: true } });
    return cart?.id ?? null;
  }

  load(cartId: string): Promise<CartRow> {
    return this.prisma.cart.findUniqueOrThrow({ where: { id: cartId }, select: cartSelect });
  }

  /**
   * Locks the cart row first, so two tabs adding the same book queue up instead of losing an
   * increment.
   */
  async write(
    cartId: string,
    change: (tx: Prisma.TransactionClient) => Promise<void>,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM carts WHERE id = ${cartId}::uuid FOR UPDATE`;
      await change(tx);
      await tx.cart.update({
        where: { id: cartId },
        data: { updatedAt: new Date() },
        select: { id: true },
      });
    });
  }
}
