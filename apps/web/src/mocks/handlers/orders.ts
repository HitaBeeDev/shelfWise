import type { OrderItem, OrderSummary } from "@shelfwise/shared";

import { buildOrder, db, type MockOrder, nextId, orderNumber } from "../db";
import { badRequest, conflict, handle, notFound, paginate } from "../define";
import { emitAdminEvent, later } from "../events";
import { resolveCart } from "./cart";

/** How long the fake "payment" takes at each step, so the confirmation page can poll. */
const PAYMENT_STEP_MS = Number(process.env.MOCK_PAYMENT_STEP_MS ?? 2000);
const AUTHORIZE_AFTER_MS = PAYMENT_STEP_MS;
const CAPTURE_AFTER_MS = PAYMENT_STEP_MS;

export function toOrderSummary(order: MockOrder): OrderSummary {
  return {
    id: order.id,
    number: order.number,
    status: order.status,
    email: order.email,
    createdAt: order.createdAt,
    totalCents: order.totals.totalCents,
    itemCount: order.items.reduce((n, i) => n + i.quantity, 0),
  };
}

export function publicOrder(order: MockOrder) {
  const { userId: _userId, ...rest } = order;
  return rest;
}

export function setStatus(order: MockOrder, status: MockOrder["status"]) {
  const from = order.status;
  order.status = status;
  const at = new Date().toISOString();
  order.history.push({ status, at });
  emitAdminEvent("order.status_changed", {
    orderId: order.id,
    number: order.number,
    from,
    to: status,
    at,
  });
}

/** Stock down by `quantity`; emits `stock.low` once when it crosses the threshold. */
export function takeStock(productId: string, quantity: number) {
  const product = db.products.find((p) => p.id === productId);
  if (!product) return;
  const before = product.stock;
  product.stock = Math.max(0, before - quantity);
  if (before > product.lowStockThreshold && product.stock <= product.lowStockThreshold) {
    emitAdminEvent("stock.low", {
      productId: product.id,
      slug: product.slug,
      title: product.title,
      stock: product.stock,
      threshold: product.lowStockThreshold,
      at: new Date().toISOString(),
    });
  }
}

/**
 * Simulates Stripe + the webhook (Phase 14): authorise → reserve all stock or cancel →
 * capture. Emails starting with "decline" get a failed payment, to test that path.
 */
function simulatePayment(order: MockOrder, cartId: string) {
  later(AUTHORIZE_AFTER_MS, () => {
    if (order.status !== "PENDING") return;
    if (order.email.startsWith("decline")) {
      order.cancelReason = "PAYMENT_FAILED";
      setStatus(order, "CANCELLED");
      return;
    }
    const allInStock = order.items.every(
      (item) => (db.products.find((p) => p.id === item.productId)?.stock ?? 0) >= item.quantity,
    );
    if (!allInStock) {
      // Never charge for a book that isn't there: release the authorisation instead.
      order.cancelReason = "OUT_OF_STOCK";
      setStatus(order, "CANCELLED");
      return;
    }
    for (const item of order.items) takeStock(item.productId, item.quantity);
    setStatus(order, "AUTHORIZED");

    // Remove only what was bought from the cart; the user may have added more since.
    const cart = db.carts.get(cartId);
    if (cart) {
      for (const item of order.items) {
        const line = cart.lines.find((l) => l.productId === item.productId);
        if (line) line.quantity -= item.quantity;
      }
      cart.lines = cart.lines.filter((l) => l.quantity > 0);
    }

    later(CAPTURE_AFTER_MS, () => {
      if (order.status !== "AUTHORIZED") return;
      setStatus(order, "PAID");
      emitAdminEvent("order.paid", {
        orderId: order.id,
        number: order.number,
        totalCents: order.totals.totalCents,
        itemCount: order.items.reduce((n, i) => n + i.quantity, 0),
        at: new Date().toISOString(),
      });
    });
  });
}

export const orderHandlers = [
  handle("checkout.create", ({ user, cookies, headers, body }) => {
    const cart = resolveCart(user?.id ?? null, cookies, headers);
    if (cart.lines.length === 0) throw badRequest("Your cart is empty.");
    const soldOutLines = cart.lines.filter((l) => {
      const p = db.products.find((x) => x.id === l.productId);
      return !p || !p.isActive || p.stock === 0;
    });
    if (soldOutLines.length > 0) {
      throw conflict("Some books in your cart are sold out. Remove them to check out.");
    }

    const items: OrderItem[] = [];
    const soldOut: string[] = [];
    for (const line of cart.lines) {
      const product = db.products.find((p) => p.id === line.productId && p.isActive);
      if (!product || product.stock < line.quantity) {
        soldOut.push(product?.title ?? "A book");
        continue;
      }
      items.push({
        id: nextId("oit"),
        productId: product.id,
        productSlug: product.slug,
        title: product.title,
        authorNames: product.authorNames,
        format: product.format,
        isbn: product.isbn,
        coverId: product.coverId,
        quantity: line.quantity,
        // Server price, never the client's.
        unitPriceCents: product.priceCents,
        lineTotalCents: product.priceCents * line.quantity,
        vatRateBps: 700,
      });
    }
    if (soldOut.length > 0) {
      throw conflict(
        `Not enough stock for: ${soldOut.join(", ")}. Update your cart and try again.`,
      );
    }

    db.counters.order++;
    const order = buildOrder({
      id: nextId("ord"),
      number: orderNumber(db.counters.order),
      userId: user?.id ?? null,
      email: body.email,
      name: body.shippingAddress.fullName,
      items,
      status: "PENDING",
      createdAt: new Date(),
      shippingMethod: body.shippingMethod,
      address: body.shippingAddress,
    });
    db.orders.unshift(order);
    emitAdminEvent("order.created", {
      orderId: order.id,
      number: order.number,
      totalCents: order.totals.totalCents,
      itemCount: order.items.reduce((n, i) => n + i.quantity, 0),
      at: order.createdAt,
    });
    simulatePayment(order, cart.id);

    return {
      orderId: order.id,
      orderNumber: order.number,
      totals: order.totals,
      clientSecret: `pi_mock_${order.id}_secret_mock`,
    };
  }),

  handle("orders.list", ({ user, query }) => {
    const own = db.orders.filter((o) => o.userId === user?.id).map(toOrderSummary);
    return paginate(own, query.page, query.limit);
  }),

  handle("orders.get", ({ user, params }) => {
    const order = db.orders.find((o) => o.number === params.number);
    // 404, not 403, for other people's orders: don't confirm that the number exists.
    if (!order || order.userId !== user?.id) throw notFound("Order");
    return publicOrder(order);
  }),

  handle("orders.status", ({ params }) => {
    const order = db.orders.find((o) => o.number === params.number);
    if (!order) throw notFound("Order");
    return { number: order.number, status: order.status, cancelReason: order.cancelReason };
  }),

  // Stripe isn't involved in the mock; payments are simulated by `checkout.create`.
  handle("payments.webhook", () => undefined),
];
