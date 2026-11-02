import { type Cart, MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";

import { db, type MockCart, nextId } from "../db";
import { CART_COOKIE, clearCookie, conflict, handle, notFound, setCookie } from "../define";
import { toSummary } from "./catalog";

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
    if (existing) existing.quantity = Math.min(existing.quantity + line.quantity, cap);
    else if (cap > 0) cart.lines.push({ ...line, quantity: Math.min(line.quantity, cap) });
  }
  db.carts.delete(guest.id);
  clearCookie(headers, CART_COOKIE, "/api/v1");
}

/** Prices are always recomputed here; lines flag sold-out, capped or re-priced books. */
export function toCart(cart: MockCart): Cart {
  const items = cart.lines.flatMap((line) => {
    const product = db.products.find((p) => p.id === line.productId);
    if (!product) return [];
    const notice =
      product.stock === 0 || !product.isActive
        ? ("OUT_OF_STOCK" as const)
        : line.quantity > product.stock
          ? ("QUANTITY_REDUCED" as const)
          : product.priceCents !== line.addedPriceCents
            ? ("PRICE_CHANGED" as const)
            : null;
    const quantity = Math.max(1, Math.min(line.quantity, product.stock || line.quantity));
    return [
      {
        id: line.id,
        product: toSummary(product),
        quantity,
        unitPriceCents: product.priceCents,
        lineTotalCents: notice === "OUT_OF_STOCK" ? 0 : product.priceCents * quantity,
        notice,
      },
    ];
  });
  return {
    id: cart.id,
    items,
    itemCount: items.reduce((n, i) => n + (i.notice === "OUT_OF_STOCK" ? 0 : i.quantity), 0),
    subtotalCents: items.reduce((sum, i) => sum + i.lineTotalCents, 0),
  };
}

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
    const wanted = (existing?.quantity ?? 0) + body.quantity;
    const quantity = Math.min(wanted, product.stock, MAX_CART_LINE_QUANTITY);
    if (existing) existing.quantity = quantity;
    else {
      cart.lines.push({
        id: nextId("cit"),
        productId: product.id,
        quantity,
        addedPriceCents: product.priceCents,
      });
    }
    return toCart(cart);
  }),

  handle("cart.updateItem", ({ user, cookies, headers, params, body }) => {
    const cart = resolveCart(user?.id ?? null, cookies, headers);
    const line = findLine(cart, params.itemId);
    const product = db.products.find((p) => p.id === line.productId);
    if (product && body.quantity > product.stock) {
      throw conflict(`Only ${product.stock} left in stock.`, {
        fieldErrors: { quantity: [`Only ${product.stock} left in stock.`] },
      });
    }
    line.quantity = body.quantity;
    line.addedPriceCents = product?.priceCents ?? line.addedPriceCents;
    return toCart(cart);
  }),

  handle("cart.removeItem", ({ user, cookies, headers, params }) => {
    const cart = resolveCart(user?.id ?? null, cookies, headers);
    findLine(cart, params.itemId);
    cart.lines = cart.lines.filter((l) => l.id !== params.itemId);
    return toCart(cart);
  }),
];
