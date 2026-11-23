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

/** Gift options as the two cart / order line columns. */
export function giftColumns(gift: GiftOptions | null): {
  isGift: boolean;
  giftMessage: string | null;
} {
  return gift
    ? { isGift: true, giftMessage: normalizeGiftMessage(gift.message) }
    : { isGift: false, giftMessage: null };
}

/** The two columns back as the contract's gift options (null: not a gift). */
export function giftOf(row: { isGift: boolean; giftMessage: string | null }): GiftOptions | null {
  return row.isGift ? { message: row.giftMessage } : null;
}

/** A 409 with `details.fieldErrors`, so the cart shows it next to the quantity. */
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
 * ★ The server cart is the source of truth (CHECKLIST 13). A signed-in user has exactly
 * one cart (`carts.user_id` is unique), found or created on first use, on any device. A
 * guest's cart is found by the SHA-256 of the cookie token; no or unknown token (e.g. a
 * cart deleted after 30 days unused) starts a new guest cart with a new token, never
 * reusing a token the client sent. The client never holds cart contents or prices.
 */
@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wishlist: WishlistService,
  ) {}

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

  /** The owner's cart id, without creating a cart (checkout of nothing is an error). */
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
        // Saved for later (CHECKLIST 25.7): a guest's saved book joins only if the user
        // has no line for it; a guest's cart line brings a book the user saved back into
        // the cart. Otherwise the user's line stays as it is.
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
        // Gift options chosen as a guest join a line the user had without any; the user's
        // own choice wins when both have some.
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
      // user's cart instead, where the merge just put them.
      await tx.order.updateMany({
        where: { cartId: guestId, cartItemsRemovedAt: null },
        data: { cartId: userCart.id },
      });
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
  async get(owner: CartOwner): Promise<CartResult> {
    const { cart, issuedToken } = await this.resolve(owner);
    return { cart: await this.toCart(cart), issuedToken };
  }

  /**
   * `POST /cart/items`: add a book, or raise its quantity if it is already in the cart.
   * The quantity is capped by the stock left and MAX_CART_LINE_QUANTITY (never an error
   * for asking too many); a book that can't be bought at all is a 404 / 409. The client
   * sends only the book and a quantity, never a price.
   */
  async addItem(owner: CartOwner, input: AddCartItemInput): Promise<CartResult> {
    // Refuse an unknown or unsellable book before any cart exists: a cookieless request
    // for a bad id must not leave an empty guest cart behind. Checked again, under the
    // cart lock, below.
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
      // A book saved for later comes back with the quantity asked for, not added to it.
      const quantity = Math.min(
        (existing && !existing.savedAt ? existing.quantity : 0) + input.quantity,
        product.stock,
        MAX_CART_LINE_QUANTITY,
      );
      // Adding again counts as seeing the current price and stock: warnings clear. Gift
      // options are replaced only when the request has them.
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
   * `PATCH /cart/items/:id`: set a line's quantity and/or its gift options. Unlike adding,
   * asking for more than the stock left is a 409 with a field error ("Only 3 left in
   * stock."): the shopper typed that number and should see why it wasn't taken. Gift
   * options alone can change on a sold-out line too (it can't be checked out anyway).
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
        // Saving remembers today's price, so a change while it waits is reported.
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

  /** `DELETE /cart/items/:id`: remove a line. */
  async removeItem(owner: CartOwner, itemId: string): Promise<CartResult> {
    const { cart, issuedToken } = await this.resolve(owner);
    await this.write(cart.id, async (tx) => {
      const line = await this.lineOf(tx, cart.id, itemId);
      await tx.cartItem.delete({ where: { id: line.id }, select: { id: true } });
    });
    return { cart: await this.reload(cart.id), issuedToken };
  }

  /**
   * ★ "Move to wishlist" (CHECKLIST 25.7), signed-in only: the book goes onto the main
   * wishlist (the heart's rules: idempotent, withdrawn books 404, full list 409), then the
   * line (in the cart or saved for later) is taken out. Saving first means a failure
   * leaves the line where it was; repeating is safe.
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
   * ★ After payment (CHECKLIST 13): take exactly the order's books and quantities out of
   * the cart it was placed from, never clear the cart (`removePurchased()`): the shopper
   * may have added books in another tab while paying. For Phase 14's "payment succeeded"
   * handler, inside or right after the PENDING → PAID change.
   *
   * Idempotent: the order row is locked and `cart_items_removed_at` set in the same
   * transaction, so a webhook delivered twice removes once. Returns how many lines were
   * lowered and removed, or null when there was nothing to do (already done, or the
   * cart is gone).
   */
  async removePurchased(orderId: string): Promise<{ lowered: number; removed: number } | null> {
    return this.prisma.$transaction((tx) => this.removePurchasedIn(tx, orderId));
  }

  /** `removePurchased()` inside the caller's transaction (the payment webhook's). */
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
      await markDone(); // the cart expired or was deleted: nothing left to take out
      return null;
    }
    await tx.$queryRaw`SELECT id FROM carts WHERE id = ${order.cartId}::uuid FOR UPDATE`;
    const [lines, purchased] = await Promise.all([
      // Saved-for-later lines weren't in the order: they stay.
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
   * One cart write: a transaction that locks the cart row first, so two tabs adding the
   * same book at once queue up instead of losing an increment, and bumps `updated_at`
   * (the 30-day cleanup's clock).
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
   * A line of **this** cart. An id from someone else's cart is the same 404 as a missing
   * one: the item id alone never grants access.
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
   * The contract's Cart, priced now (`priceLine()`): current prices, sold-out books kept
   * but not counted, quantities above the stock lowered and stored.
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
