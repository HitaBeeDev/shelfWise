import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  type AddCartItemInput,
  type Cart,
  type CartItem,
  type GiftOptions,
  MAX_CART_LINE_QUANTITY,
  normalizeGiftMessage,
  type SavedCartItem,
  type UpdateCartItemInput,
} from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";
import { WishlistService } from "../users/wishlist.service.js";
import { priceLine, priceSavedLine } from "./cart-line.js";
import { hashGuestToken, newGuestToken } from "./guest-cookie.js";
import { mergedQuantity } from "./merge.js";
import { removePurchased } from "./purchased.js";

/** A guest token is null until there's a valid cookie. */
export type CartOwner = { kind: "user"; userId: string } | { kind: "guest"; token: string | null };

/**
 * Reading a guest cart counts as use for the 30-day cleanup, but bumps `updated_at` at most
 * this often so a busy cart page doesn't write on every request.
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
      seenPriceCents: true,
      quantityReduced: true,
      isGift: true,
      giftMessage: true,
      savedAt: true,
      product: { select: { ...summarySelect, isActive: true } },
    },
  },
} satisfies Prisma.CartSelect;

type CartRow = Prisma.CartGetPayload<{ select: typeof cartSelect }>;

type Tx = Prisma.TransactionClient;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_SUCH_BOOK = "No book with that id.";
const NO_SUCH_LINE = "That book is no longer in your cart.";
const SOLD_OUT = "This book is sold out.";
export const SAVED_SOLD_OUT = "This book is sold out, so it stays saved for later.";
export const SAVED_LINE = "Move it back to your cart first.";

export function giftColumns(gift: GiftOptions | null): {
  isGift: boolean;
  giftMessage: string | null;
} {
  return gift
    ? { isGift: true, giftMessage: normalizeGiftMessage(gift.message) }
    : { isGift: false, giftMessage: null };
}

export function giftOf(row: { isGift: boolean; giftMessage: string | null }): GiftOptions | null {
  return row.isGift ? { message: row.giftMessage } : null;
}

/** Field errors so the cart shows it next to the quantity. */
function quantityConflict(message: string): ConflictException {
  return new ConflictException({
    statusCode: 409,
    error: "Conflict",
    message,
    details: { fieldErrors: { quantity: [message] } },
  });
}

export interface CartResult {
  cart: Cart;
  /** Set when a new guest cart was created: the controller sends it as the cookie. */
  issuedToken: string | null;
}

export interface ResolvedCart {
  cart: CartRow;
  /** Set when a new guest cart was created: the controller sends it as the cookie. */
  issuedToken: string | null;
}

/**
 * The server cart is the source of truth. An unknown guest token starts a new cart with a
 * new token, never reusing one the client sent.
 */
@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wishlist: WishlistService,
  ) {}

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
    if (owner.kind === "user") {
      const cart = await this.prisma.cart.findUnique({
        where: { userId: owner.userId },
        select: { id: true },
      });
      return cart?.id ?? null;
    }
    if (!owner.token) return null;
    const cart = await this.prisma.cart.findUnique({
      where: { guestTokenHash: hashGuestToken(owner.token) },
      select: { id: true },
    });
    return cart?.id ?? null;
  }

  /**
   * The guest cart row is locked first, so two requests merging the same cookie can't count
   * its books twice: the second waits, then finds the guest cart gone.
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
        seenPriceCents: true,
        isGift: true,
        giftMessage: true,
        savedAt: true,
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
          select: {
            id: true,
            items: { select: { productId: true, quantity: true, isGift: true, savedAt: true } },
          },
        }),
      ]);
      const userLines = new Map(userCart.items.map((i) => [i.productId, i]));
      for (const line of guestLines) {
        const userLine = userLines.get(line.productId);
        // A guest's saved book joins only if the user has no line for it; a guest's cart line
        // brings a book the user saved back into the cart.
        if (line.savedAt) {
          if (!userLine) {
            await tx.cartItem.create({
              data: {
                cartId: userCart.id,
                productId: line.productId,
                quantity: line.quantity,
                seenPriceCents: line.seenPriceCents,
                isGift: line.isGift,
                giftMessage: line.giftMessage,
                savedAt: line.savedAt,
              },
              select: { id: true },
            });
          }
          continue;
        }
        const userSaved = userLine?.savedAt != null;
        const quantity = mergedQuantity(
          userSaved ? null : (userLine?.quantity ?? null),
          line.quantity,
          line.product.stock,
          line.product.isActive,
        );
        // The user's own gift options win when both have some.
        const gift =
          line.isGift && !userLine?.isGift && line.product.isActive && line.product.stock > 0
            ? { isGift: true, giftMessage: line.giftMessage }
            : null;
        if (quantity === null && gift === null) continue;
        await tx.cartItem.upsert({
          where: { cartId_productId: { cartId: userCart.id, productId: line.productId } },
          create: {
            cartId: userCart.id,
            productId: line.productId,
            quantity: quantity ?? line.quantity,
            seenPriceCents: line.seenPriceCents,
            isGift: line.isGift,
            giftMessage: line.giftMessage,
          },
          update: {
            ...(quantity === null ? {} : { quantity }),
            ...gift,
            ...(userSaved && quantity !== null && { savedAt: null }),
          },
          select: { id: true },
        });
      }
      // An order paid from the guest cart but not yet confirmed takes its books out of the
      // user's cart, where the merge just put them.
      await tx.order.updateMany({
        where: { cartId: guestId, cartItemsRemovedAt: null },
        data: { cartId: userCart.id },
      });
      await tx.cart.delete({ where: { id: guestId }, select: { id: true } });
      await tx.cart.update({
        where: { id: userCart.id },
        data: { updatedAt: new Date() },
        select: { id: true },
      });
      return true;
    });
  }

  async get(owner: CartOwner): Promise<CartResult> {
    const { cart, issuedToken } = await this.resolve(owner);
    return { cart: await this.toCart(cart), issuedToken };
  }

  /**
   * Asking for too many is capped silently, never an error.
   */
  async addItem(owner: CartOwner, input: AddCartItemInput): Promise<CartResult> {
    // Checked before any cart exists so a bad id doesn't leave an empty guest cart behind;
    // checked again under the cart lock.
    const sellable = UUID.test(input.productId)
      ? await this.prisma.product.findFirst({
          where: { id: input.productId, isActive: true },
          select: { stock: true },
        })
      : null;
    if (!sellable) throw new NotFoundException(NO_SUCH_BOOK);
    if (sellable.stock <= 0) throw new ConflictException(SOLD_OUT);
    const { cart, issuedToken } = await this.resolve(owner);
    await this.write(cart.id, async (tx) => {
      const product = await tx.product.findFirst({
        where: { id: input.productId, isActive: true },
        select: { stock: true, priceCents: true },
      });
      if (!product) throw new NotFoundException(NO_SUCH_BOOK);
      if (product.stock <= 0) throw new ConflictException(SOLD_OUT);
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

  /**
   * Unlike adding, too many is a 409 with a field error: the shopper typed that number and
   * should see why it wasn't taken.
   */
  async updateItem(
    owner: CartOwner,
    itemId: string,
    input: UpdateCartItemInput,
  ): Promise<CartResult> {
    const { cart, issuedToken } = await this.resolve(owner);
    await this.write(cart.id, async (tx) => {
      const line = await this.lineOf(tx, cart.id, itemId);
      const { product } = line;
      const gift = input.gift === undefined ? {} : giftColumns(input.gift);
      if (input.savedForLater === true) {
        await tx.cartItem.update({
          where: { id: line.id },
          data: {
            savedAt: line.savedAt ?? new Date(),
            seenPriceCents: line.savedAt ? undefined : product.priceCents,
            quantityReduced: false,
            ...gift,
          },
          select: { id: true },
        });
        return;
      }
      if (input.savedForLater === false && line.savedAt) {
        if (!product.isActive || product.stock <= 0) throw new ConflictException(SAVED_SOLD_OUT);
        const quantity = Math.min(
          input.quantity ?? line.quantity,
          product.stock,
          MAX_CART_LINE_QUANTITY,
        );
        await tx.cartItem.update({
          where: { id: line.id },
          data: {
            savedAt: null,
            quantity,
            seenPriceCents: product.priceCents,
            quantityReduced: false,
            ...gift,
          },
          select: { id: true },
        });
        return;
      }
      if (line.savedAt && input.quantity !== undefined) throw new BadRequestException(SAVED_LINE);
      if (input.quantity === undefined) {
        await tx.cartItem.update({ where: { id: line.id }, data: gift, select: { id: true } });
        return;
      }
      if (!product.isActive || product.stock <= 0) throw quantityConflict(SOLD_OUT);
      if (input.quantity > product.stock) {
        throw quantityConflict(`Only ${product.stock} left in stock.`);
      }
      await tx.cartItem.update({
        where: { id: line.id },
        data: {
          quantity: input.quantity,
          seenPriceCents: product.priceCents,
          quantityReduced: false,
          ...gift,
        },
        select: { id: true },
      });
    });
    return { cart: await this.reload(cart.id), issuedToken };
  }

  async removeItem(owner: CartOwner, itemId: string): Promise<CartResult> {
    const { cart, issuedToken } = await this.resolve(owner);
    await this.write(cart.id, async (tx) => {
      const line = await this.lineOf(tx, cart.id, itemId);
      await tx.cartItem.delete({ where: { id: line.id }, select: { id: true } });
    });
    return { cart: await this.reload(cart.id), issuedToken };
  }

  /**
   * Saves before removing, so a failure leaves the line where it was.
   */
  async moveToWishlist(userId: string, itemId: string): Promise<CartResult> {
    const { cart, issuedToken } = await this.resolve({ kind: "user", userId });
    const line = UUID.test(itemId)
      ? await this.prisma.cartItem.findFirst({
          where: { id: itemId, cartId: cart.id },
          select: { id: true, productId: true },
        })
      : null;
    if (!line) throw new NotFoundException(NO_SUCH_LINE);
    await this.wishlist.add(userId, line.productId);
    await this.write(cart.id, async (tx) => {
      await tx.cartItem.deleteMany({ where: { id: line.id, cartId: cart.id } });
    });
    return { cart: await this.reload(cart.id), issuedToken };
  }

  /**
   * Removes exactly the order's books, never clearing the cart: the shopper may have added
   * books in another tab while paying. Idempotent via `cart_items_removed_at` under the
   * order lock.
   */
  async removePurchased(orderId: string): Promise<{ lowered: number; removed: number } | null> {
    return this.prisma.$transaction((tx) => this.removePurchasedIn(tx, orderId));
  }

  async removePurchasedIn(
    tx: Tx,
    orderId: string,
  ): Promise<{ lowered: number; removed: number } | null> {
    const locked = await tx.$queryRaw<{ cartId: string | null; removedAt: Date | null }[]>`
      SELECT cart_id::text AS "cartId", cart_items_removed_at AS "removedAt"
      FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
    const order = locked[0];
    if (!order) throw new NotFoundException("No order with that id.");
    if (order.removedAt) return null;
    const markDone = () =>
      tx.order.update({
        where: { id: orderId },
        data: { cartItemsRemovedAt: new Date() },
        select: { id: true },
      });
    if (!order.cartId) {
      await markDone(); // the cart is gone
      return null;
    }
    await tx.$queryRaw`SELECT id FROM carts WHERE id = ${order.cartId}::uuid FOR UPDATE`;
    const [lines, purchased] = await Promise.all([
      tx.cartItem.findMany({
        where: { cartId: order.cartId, savedAt: null },
        select: { id: true, productId: true, quantity: true },
      }),
      tx.orderItem.findMany({
        where: { orderId },
        select: { productId: true, quantity: true },
      }),
    ]);
    const { lower, remove } = removePurchased(lines, purchased);
    for (const { id, quantity } of lower) {
      await tx.cartItem.update({ where: { id }, data: { quantity }, select: { id: true } });
    }
    if (remove.length > 0) await tx.cartItem.deleteMany({ where: { id: { in: remove } } });
    await tx.cart.update({
      where: { id: order.cartId },
      data: { updatedAt: new Date() },
      select: { id: true },
    });
    await markDone();
    return { lowered: lower.length, removed: remove.length };
  }

  /**
   * Locks the cart row first, so two tabs adding the same book queue up instead of losing an
   * increment.
   */
  private async write(cartId: string, change: (tx: Tx) => Promise<void>): Promise<void> {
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

  /**
   * Someone else's line is the same 404 as a missing one.
   */
  private async lineOf(tx: Tx, cartId: string, itemId: string) {
    const line = UUID.test(itemId)
      ? await tx.cartItem.findFirst({
          where: { id: itemId, cartId },
          select: {
            id: true,
            quantity: true,
            savedAt: true,
            product: { select: { stock: true, priceCents: true, isActive: true } },
          },
        })
      : null;
    if (!line) throw new NotFoundException(NO_SUCH_LINE);
    return line;
  }

  private async reload(cartId: string): Promise<Cart> {
    const cart = await this.prisma.cart.findUniqueOrThrow({
      where: { id: cartId },
      select: cartSelect,
    });
    return this.toCart(cart);
  }

  /**
   */
  private async toCart(cart: CartRow): Promise<Cart> {
    const lowered: { id: string; quantity: number }[] = [];
    const saved = cart.items
      .filter((row) => row.savedAt !== null)
      .sort((a, b) => b.savedAt!.getTime() - a.savedAt!.getTime())
      .map((row): SavedCartItem => {
        const { isActive: _active, ...summaryRow } = row.product;
        return {
          id: row.id,
          product: toSummary(summaryRow),
          ...priceSavedLine(row, row.product),
          savedAt: row.savedAt!.toISOString(),
          gift: giftOf(row),
        };
      });
    const items = cart.items
      .filter((row) => row.savedAt === null)
      .map((row): CartItem => {
        const { isActive, ...summaryRow } = row.product;
        const priced = priceLine(row, { ...row.product, isActive });
        if (priced.store) lowered.push({ id: row.id, quantity: priced.store.quantity });
        return {
          id: row.id,
          product: toSummary(summaryRow),
          quantity: priced.quantity,
          unitPriceCents: priced.unitPriceCents,
          lineTotalCents: priced.lineTotalCents,
          notice: priced.notice,
          previousUnitPriceCents: priced.previousUnitPriceCents,
          gift: giftOf(row),
        };
      });
    if (lowered.length > 0) {
      await this.prisma.$transaction(
        lowered.map(({ id, quantity }) =>
          this.prisma.cartItem.update({
            where: { id },
            data: { quantity, quantityReduced: true },
            select: { id: true },
          }),
        ),
      );
    }
    return {
      id: cart.id,
      items,
      itemCount: items.reduce((n, i) => n + (i.notice === "OUT_OF_STOCK" ? 0 : i.quantity), 0),
      subtotalCents: items.reduce((sum, i) => sum + i.lineTotalCents, 0),
      saved,
    };
  }
}
