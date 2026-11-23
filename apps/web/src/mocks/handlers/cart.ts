import {
  type Cart,
  type GiftOptions,
  MAX_CART_LINE_QUANTITY,
  normalizeGiftMessage,
} from "@shelfwise/shared";

import { db, type MockCart, nextId } from "../db";
import {
  badRequest,
  CART_COOKIE,
  clearCookie,
  conflict,
  handle,
  MockHttpError,
  notFound,
  setCookie,
} from "../define";
import { toSummary } from "./catalog";
import { addToMainWishlist } from "./personal";

/** The signed-in user's cart, else the guest cart from the cookie, else a new guest cart. */
export function resolveCart(
  userId: string | null,
  cookies: Record<string, string>,
  headers: Headers,
): MockCart {
  if (userId) {
    let cart = [...db.carts.values()].find((c) => c.userId === userId);
    if (!cart) {
      cart = { id: nextId("crt"), userId, lines: [] };
      db.carts.set(cart.id, cart);
    }
    return cart;
  }
  const guestId = cookies[CART_COOKIE];
  const existing = guestId ? db.carts.get(guestId) : undefined;
  if (existing && existing.userId === null) return existing;
  const cart: MockCart = { id: nextId("crt"), userId: null, lines: [] };
  db.carts.set(cart.id, cart);
  setCookie(headers, CART_COOKIE, cart.id, "/api/v1");
  return cart;
}

/** On sign-in: guest lines join the user's cart (quantities summed, capped by stock). */
export function mergeGuestCart(userId: string, cookies: Record<string, string>, headers: Headers) {
  const guestId = cookies[CART_COOKIE];
  const guest = guestId ? db.carts.get(guestId) : undefined;
  if (!guest || guest.userId !== null) return;
  const cart = resolveCart(userId, {}, headers);
  for (const line of guest.lines) {
    const product = db.products.find((p) => p.id === line.productId);
    const cap = Math.min(product?.stock ?? 0, MAX_CART_LINE_QUANTITY);
    const existing = cart.lines.find((l) => l.productId === line.productId);
    // Like the API: a guest's saved book joins only if the user has no line for it; a
    // guest's cart line brings back a book the user saved.
    if (line.savedAt) {
      if (!existing) cart.lines.push({ ...line });
      continue;
    }
    if (existing?.savedAt) {
      if (cap > 0)
        Object.assign(existing, { savedAt: null, quantity: Math.min(line.quantity, cap) });
      continue;
    }
    if (existing) {
      existing.quantity = Math.min(existing.quantity + line.quantity, cap);
      // Like the API: the guest's gift options join a line that had none.
      if (!existing.gift && line.gift && cap > 0) existing.gift = line.gift;
    } else if (cap > 0) cart.lines.push({ ...line, quantity: Math.min(line.quantity, cap) });
  }
  db.carts.delete(guest.id);
  clearCookie(headers, CART_COOKIE, "/api/v1");
}

/**
 * Prices are always recomputed here. Lines flag what changed since the book was added:
 * sold out, quantity lowered to the stock left (the lower quantity is stored, like the real
 * API will), or a new list price. A flag stays until the user changes that line.
 */
export function toCart(cart: MockCart): Cart {
  const saved = cart.lines
    .filter((l) => l.savedAt)
    .sort((a, b) => b.savedAt!.localeCompare(a.savedAt!))
    .flatMap((line) => {
      const product = db.products.find((p) => p.id === line.productId);
      if (!product) return [];
      const available = product.isActive && product.stock > 0;
      return [
        {
          id: line.id,
          product: toSummary(product),
          quantity: available ? Math.min(line.quantity, product.stock) : line.quantity,
          unitPriceCents: product.priceCents,
          available,
          previousUnitPriceCents:
            product.priceCents !== line.addedPriceCents ? line.addedPriceCents : null,
          savedAt: line.savedAt!,
          gift: line.gift ?? null,
        },
      ];
    });
  const items = cart.lines
    .filter((l) => !l.savedAt)
    .flatMap((line) => {
      const product = db.products.find((p) => p.id === line.productId);
      if (!product) return [];
      const soldOut = product.stock === 0 || !product.isActive;
      if (!soldOut && line.quantity > product.stock) {
        line.quantity = product.stock;
        line.reducedToStock = true;
      }
      const priceChanged = product.priceCents !== line.addedPriceCents;
      const notice = soldOut
        ? ("OUT_OF_STOCK" as const)
        : line.reducedToStock
          ? ("QUANTITY_REDUCED" as const)
          : priceChanged
            ? ("PRICE_CHANGED" as const)
            : null;
      return [
        {
          id: line.id,
          product: toSummary(product),
          quantity: line.quantity,
          unitPriceCents: product.priceCents,
          lineTotalCents: soldOut ? 0 : product.priceCents * line.quantity,
          notice,
          previousUnitPriceCents: notice === "PRICE_CHANGED" ? line.addedPriceCents : null,
          gift: line.gift ?? null,
        },
      ];
    });
  return {
    id: cart.id,
    items,
    itemCount: items.reduce((n, i) => n + (i.notice === "OUT_OF_STOCK" ? 0 : i.quantity), 0),
    subtotalCents: items.reduce((sum, i) => sum + i.lineTotalCents, 0),
    saved,
  };
}

/** Trimmed, an empty message stored as none: the API's rule. */
const giftOf = (gift: GiftOptions | null): GiftOptions | null =>
  gift ? { message: normalizeGiftMessage(gift.message) } : null;

function findLine(cart: MockCart, itemId: string | undefined) {
  const line = cart.lines.find((l) => l.id === itemId);
  if (!line) throw notFound("Cart item");
  return line;
}

export const cartHandlers = [
  handle("cart.get", ({ user, cookies, headers }) =>
    toCart(resolveCart(user?.id ?? null, cookies, headers)),
  ),

  handle("cart.addItem", ({ user, cookies, headers, body }) => {
    const cart = resolveCart(user?.id ?? null, cookies, headers);
    const product = db.products.find((p) => p.id === body.productId && p.isActive);
    if (!product) throw notFound("Book");
    if (product.stock === 0) throw conflict("This book is sold out.");
    const existing = cart.lines.find((l) => l.productId === product.id);
    // A saved book comes back with the quantity asked for.
    const wanted = (existing && !existing.savedAt ? existing.quantity : 0) + body.quantity;
    const quantity = Math.min(wanted, product.stock, MAX_CART_LINE_QUANTITY);
    if (existing) {
      existing.quantity = quantity;
      existing.addedPriceCents = product.priceCents;
      existing.reducedToStock = false;
      existing.savedAt = null;
      if (body.gift !== undefined) existing.gift = giftOf(body.gift);
    } else {
      cart.lines.push({
        id: nextId("cit"),
        productId: product.id,
        quantity,
        addedPriceCents: product.priceCents,
        gift: giftOf(body.gift ?? null),
      });
    }
    return toCart(cart);
  }),

  handle("cart.updateItem", ({ user, cookies, headers, params, body }) => {
    const cart = resolveCart(user?.id ?? null, cookies, headers);
    const line = findLine(cart, params.itemId);
    const product = db.products.find((p) => p.id === line.productId);
    if (body.gift !== undefined) line.gift = giftOf(body.gift);
    if (body.savedForLater === true) {
      if (!line.savedAt) {
        line.savedAt = new Date().toISOString();
        line.addedPriceCents = product?.priceCents ?? line.addedPriceCents;
        line.reducedToStock = false;
      }
      return toCart(cart);
    }
    if (body.savedForLater === false && line.savedAt) {
      if (!product?.isActive || product.stock === 0) {
        throw conflict("This book is sold out, so it stays saved for later.");
      }
      line.savedAt = null;
      line.quantity = Math.min(
        body.quantity ?? line.quantity,
        product.stock,
        MAX_CART_LINE_QUANTITY,
      );
      line.addedPriceCents = product.priceCents;
      line.reducedToStock = false;
      return toCart(cart);
    }
    if (line.savedAt && body.quantity !== undefined) {
      throw badRequest("Move it back to your cart first.");
    }
    if (body.quantity !== undefined && product && body.quantity > product.stock) {
      throw conflict(`Only ${product.stock} left in stock.`, {
        fieldErrors: { quantity: [`Only ${product.stock} left in stock.`] },
      });
    }
    if (body.quantity === undefined) return toCart(cart);
    line.quantity = body.quantity;
    // Changing the line counts as seeing the new price and stock: clear the warnings.
    line.addedPriceCents = product?.priceCents ?? line.addedPriceCents;
    line.reducedToStock = false;
    return toCart(cart);
  }),

  handle("cart.moveToWishlist", ({ user, cookies, headers, params }) => {
    if (!user) throw new MockHttpError(401, "Unauthorized", "Sign in to use your wishlist.");
    const cart = resolveCart(user.id, cookies, headers);
    const line = findLine(cart, params.itemId);
    addToMainWishlist(user.id, line.productId);
    cart.lines = cart.lines.filter((l) => l !== line);
    return toCart(cart);
  }),

  handle("cart.removeItem", ({ user, cookies, headers, params }) => {
    const cart = resolveCart(user?.id ?? null, cookies, headers);
    findLine(cart, params.itemId);
    cart.lines = cart.lines.filter((l) => l.id !== params.itemId);
    return toCart(cart);
  }),
];
