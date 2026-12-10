import { Injectable } from "@nestjs/common";
import {
  type AddCartItemInput,
  MAX_CART_LINE_QUANTITY,
  type UpdateCartItemInput,
} from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { applyLineUpdate, findCartLine } from "./cart-line-update.js";
import { type CartOwner, type CartResult, giftColumns } from "./cart-row.js";
import { CartStore } from "./cart-store.service.js";
import { CartView } from "./cart-view.service.js";
import { findSellableProduct } from "./sellable-product.js";

/** What a shopper does to their own cart. Every answer is the whole cart at current prices. */
@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly store: CartStore,
    private readonly view: CartView,
  ) {}

  async get(owner: CartOwner): Promise<CartResult> {
    const { cart, issuedToken } = await this.store.resolve(owner);
    return { cart: await this.view.toCart(cart), issuedToken };
  }

  /** Asking for too many is capped silently, never an error. */
  async addItem(owner: CartOwner, input: AddCartItemInput): Promise<CartResult> {
    // Checked before any cart exists so a bad id doesn't leave an empty guest cart behind;
    // checked again under the cart lock.
    await findSellableProduct(this.prisma, input.productId);
    const { cart, issuedToken } = await this.store.resolve(owner);
    await this.store.write(cart.id, async (tx) => {
      const product = await findSellableProduct(tx, input.productId);
      const key = { cartId_productId: { cartId: cart.id, productId: input.productId } };
      const existing = await tx.cartItem.findUnique({
        where: key,
        select: { quantity: true, savedAt: true },
      });
      const quantity = Math.min(
        (existing && !existing.savedAt ? existing.quantity : 0) + input.quantity,
        product.stock,
        MAX_CART_LINE_QUANTITY,
      );
      // Adding again counts as seeing the current price and stock, so warnings clear.
      const seen = {
        quantity,
        seenPriceCents: product.priceCents,
        quantityReduced: false,
        savedAt: null,
        ...(input.gift === undefined ? {} : giftColumns(input.gift)),
      };
      await tx.cartItem.upsert({
        where: key,
        create: { cartId: cart.id, productId: input.productId, ...seen },
        update: seen,
        select: { id: true },
      });
    });
    return { cart: await this.reload(cart.id), issuedToken };
  }

  async updateItem(
    owner: CartOwner,
    itemId: string,
    input: UpdateCartItemInput,
  ): Promise<CartResult> {
    const { cart, issuedToken } = await this.store.resolve(owner);
    await this.store.write(cart.id, async (tx) => {
      await applyLineUpdate(tx, await findCartLine(tx, cart.id, itemId), input);
    });
    return { cart: await this.reload(cart.id), issuedToken };
  }

  async removeItem(owner: CartOwner, itemId: string): Promise<CartResult> {
    const { cart, issuedToken } = await this.store.resolve(owner);
    await this.store.write(cart.id, async (tx) => {
      const line = await findCartLine(tx, cart.id, itemId);
      await tx.cartItem.delete({ where: { id: line.id }, select: { id: true } });
    });
    return { cart: await this.reload(cart.id), issuedToken };
  }

  private async reload(cartId: string) {
    return this.view.toCart(await this.store.load(cartId));
  }
}
