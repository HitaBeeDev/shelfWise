import {
  berlinDate,
  hasInvoice,
  invoiceNumberFor,
  type OrderItem,
  type OrderSummary,
  pickupPointAddress,
  postalCodeLooksValid,
  sameAddress,
} from "@shelfwise/shared";
import { HttpResponse } from "msw";

import { buildOrder, db, type MockOrder, nextId, orderNumber } from "../db";
import { badRequest, conflict, handle, notFound, paginate } from "../define";
import { emitAdminEvent, later } from "../events";
import { resolveCart } from "./cart";
import { priceWithCodes, storeCreditOf } from "./payments";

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
/** `productId` null: a deleted edition, nothing to count. */
export function takeStock(productId: string | null, quantity: number) {
  const product = productId ? db.products.find((p) => p.id === productId) : undefined;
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

/** Order id → cart id, for orders waiting for their payment to be confirmed. */
const awaitingPayment = new Map<string, string>();

/** Still waiting for its payment (not yet confirmed): only then can it be paid again. */
export const isAwaitingPayment = (orderId: string) => awaitingPayment.has(orderId);

export type MockPaymentOutcome = "succeeded" | "declined";

/**
 * ★ What `stripe.confirmPayment()` + the webhooks do (Phase 14), for the mock: a declined
 * card fails right away and the order stays PENDING (the reader can try another card);
 * an accepted one is authorised → stock reserved (or cancelled if it's gone) → captured.
 * Emails starting with "decline" are declined too, to test that path end to end.
 */
export function confirmMockPayment(
  orderId: string,
  outcome: MockPaymentOutcome,
): { ok: true } | { ok: false; message: string } {
  const order = db.orders.find((o) => o.id === orderId);
  const cartId = awaitingPayment.get(orderId);
  if (!order || !cartId || order.status !== "PENDING") {
    return {
      ok: false,
      message: "This payment can't be completed anymore. Please start checkout again.",
    };
  }
  if (outcome === "declined" || order.email.startsWith("decline")) {
    return { ok: false, message: "Your card was declined. Try another card." };
  }
  awaitingPayment.delete(orderId);
  simulatePayment(order, cartId);
  return { ok: true };
}

/** Authorise → reserve all stock or cancel → capture, with webhook-like delays. */
function simulatePayment(order: MockOrder, cartId: string) {
  later(AUTHORIZE_AFTER_MS, () => {
    if (order.status !== "PENDING") return;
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
        const line = cart.lines.find((l) => l.productId === item.productId && !l.savedAt);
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

/**
 * A few real postal codes for the mock (CHECKLIST 25.7); the API asks OpenPLZ. Others get
 * no answer (`known: false`), so the mock never claims a real code doesn't exist.
 */
const MOCK_PLACES: Record<string, string[]> = {
  "DE:10115": ["Berlin"],
  "DE:20095": ["Hamburg"],
  "DE:80331": ["München"],
  "DE:01945": ["Frauendorf", "Grünewald", "Guteborn", "Ruhland", "Senftenberg"],
  "DE:99999": [],
  "AT:1010": ["Wien"],
  "AT:5020": ["Salzburg"],
  "CH:8001": ["Zürich"],
};

export const orderHandlers = [
  handle("checkout.places", ({ query }) => {
    const code = query.postalCode.trim();
    const cities = MOCK_PLACES[`${query.country}:${code}`];
    return postalCodeLooksValid(query.country, code) && cities
      ? { known: true, cities }
      : { known: false, cities: [] };
  }),

  handle("checkout.create", ({ user, cookies, headers, body }) => {
    const cart = resolveCart(user?.id ?? null, cookies, headers);
    // Saved-for-later lines aren't part of the order (CHECKLIST 25.7).
    const lines = cart.lines.filter((l) => !l.savedAt);
    if (lines.length === 0) throw badRequest("Your cart is empty.");
    const soldOutLines = lines.filter((l) => {
      const p = db.products.find((x) => x.id === l.productId);
      return !p || !p.isActive || p.stock === 0;
    });
    if (soldOutLines.length > 0) {
      throw conflict("Some books in your cart are sold out. Remove them to check out.");
    }

    const items: OrderItem[] = [];
    const soldOut: string[] = [];
    for (const line of lines) {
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
        gift: line.gift ?? null,
      });
    }
    if (soldOut.length > 0) {
      throw conflict(
        `Not enough stock for: ${soldOut.join(", ")}. Update your cart and try again.`,
      );
    }

    // Promo code (shipping only) and gift cards, like the API (CHECKLIST 25.8).
    const subtotalCents = items.reduce((n, i) => n + i.lineTotalCents, 0);
    const priced = priceWithCodes({ ...body, subtotalCents, userId: user?.id ?? null });
    if (priced.problem) throw conflict(priced.problem);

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
      // Like the API (CHECKLIST 25.7): a pickup point's address comes from the point, and
      // a note is for home delivery only.
      address: body.deliveryPoint
        ? pickupPointAddress(body.deliveryPoint, body.shippingAddress)
        : body.shippingAddress,
      deliveryPoint: body.deliveryPoint ?? null,
      deliveryNote: (!body.deliveryPoint && body.deliveryNote) || null,
      // Like the API: the same as shipping is stored as none.
      billingAddress:
        body.billingAddress && !sameAddress(body.billingAddress, body.shippingAddress)
          ? body.billingAddress
          : null,
    });
    order.totals = priced.totals;
    order.promoCode = priced.promo?.code ?? null;
    for (const { card, amountCents } of priced.applied) card.balanceCents -= amountCents;
    db.orders.unshift(order);
    emitAdminEvent("order.created", {
      orderId: order.id,
      number: order.number,
      totalCents: order.totals.totalCents,
      itemCount: order.items.reduce((n, i) => n + i.quantity, 0),
      at: order.createdAt,
    });
    // Nothing is charged until the payment step confirms it (confirmMockPayment).
    awaitingPayment.set(order.id, cart.id);

    return {
      orderId: order.id,
      orderNumber: order.number,
      totals: order.totals,
      clientSecret: `pi_mock_${order.id}_secret_mock`,
      paymentProvider: "demo" as const,
    };
  }),

  handle("checkout.quote", ({ user, cookies, headers, body }) => {
    const cart = resolveCart(user?.id ?? null, cookies, headers);
    const subtotalCents = cart.lines
      .filter((l) => !l.savedAt)
      .reduce((n, l) => {
        const p = db.products.find((x) => x.id === l.productId);
        return n + (p?.priceCents ?? 0) * l.quantity;
      }, 0);
    const {
      problem: _problem,
      applied: _applied,
      ...quote
    } = priceWithCodes({
      ...body,
      subtotalCents,
      userId: user?.id ?? null,
    });
    return { ...quote, storeCreditCents: storeCreditOf(user?.id ?? null) };
  }),

  handle("orders.pay", ({ user, params }) => {
    const order = db.orders.find((o) => o.number === params.number);
    if (!order || (order.userId !== null && order.userId !== user?.id)) throw notFound("Order");
    // Confirmed but not yet authorised (the mock's delay) counts as paid, like the API.
    if (order.status !== "PENDING" || !isAwaitingPayment(order.id)) {
      throw conflict("This order is paid already.");
    }
    return {
      orderId: order.id,
      orderNumber: order.number,
      totals: order.totals,
      clientSecret: `pi_mock_${order.id}_secret_mock`,
      paymentProvider: "demo" as const,
      email: order.email,
      billingAddress: order.billingAddress ?? order.shippingAddress,
    };
  }),

  handle("orders.invoice", ({ user, params, query }) => {
    const order = db.orders.find((o) => o.number === params.number);
    if (!order || (order.userId !== user?.id && !query.token)) throw notFound("Order");
    if (!hasInvoice(order.status)) {
      throw conflict("The invoice is ready once the payment has gone through.");
    }
    return new HttpResponse(new TextEncoder().encode("%PDF-1.4\n% mock invoice\n%%EOF\n"), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Rechnung-${invoiceNumberFor(order.number)}.pdf"`,
      },
    });
  }),

  handle("orders.list", ({ user, query }) => {
    // Filters like the API (CHECKLIST 25.9): title or number, status, Berlin days.
    const q = query.q?.toLowerCase();
    const day = (iso: string) => berlinDate(new Date(iso));
    const own = db.orders
      .filter((o) => o.userId === user?.id)
      .filter(
        (o) =>
          !q ||
          o.number.toLowerCase().includes(q) ||
          o.items.some((i) => i.title.toLowerCase().includes(q)),
      )
      .filter((o) => !query.status || o.status === query.status)
      .filter((o) => !query.from || day(o.createdAt) >= query.from)
      .filter((o) => !query.to || day(o.createdAt) <= query.to)
      .map(toOrderSummary);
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

  // Stripe isn't involved in the mock; payments are confirmed by `payments.demoConfirm`.
  handle("payments.webhook", () => undefined),
];
