import {
  type BuyAgainResult,
  deliveryEstimate,
  NO_SHIP_BACK,
  orderChangeWindow,
  type OrderItem,
  type OrderReturn,
  orderTotals,
  RETURN_TRANSITIONS,
  returnEligibility,
  type Shipment,
  type ShippingMethod,
  simulateTracking,
} from "@shelfwise/shared";

import { db, nextId } from "../db";
import { badRequest, conflict, handle, notFound } from "../define";
import { textPdf } from "../pdf";
import { resolveCart } from "./cart";
import { publicOrder, setStatus } from "./orders";

/*
 * After the order, like the API: changes before dispatch, buy again,
 * parcels with the shared simulated carrier, returns, support.
 */

export function mockShipment(
  trackingNumber: string,
  method: ShippingMethod,
  lines: OrderItem[],
  shippedAt = new Date(),
): Shipment {
  const estimate = deliveryEstimate(shippedAt, method);
  const events = simulateTracking({ trackingNumber, shippedAt, now: new Date(), speed: 60 });
  return {
    id: nextId("shp"),
    carrier: "DHL (demo)",
    trackingNumber,
    shippedAt: shippedAt.toISOString(),
    estimatedDelivery: { earliest: estimate.earliest, latest: estimate.latest },
    status: events.at(-1)?.kind ?? "LABEL_CREATED",
    items: lines.map((l) => ({ title: l.title, quantity: l.quantity })),
    events,
  };
}

const ownOrder = (userId: string, number: string | undefined) => {
  const order = db.orders.find((o) => o.number === number);
  if (!order || order.userId !== userId) throw notFound("Order");
  return order;
};

export const afterSalesHandlers = [
  handle("orders.cancel", ({ user, params, body }) => {
    const order = ownOrder(user!.id, params.number);
    const changes = orderChangeWindow(order.status);
    if (!changes.canCancel) throw conflict(changes.reason ?? "This order can't be cancelled.");
    const line = body.itemId ? order.items.find((i) => i.id === body.itemId) : undefined;
    if (body.itemId && !line) throw notFound("Line");
    if (!line || order.items.length === 1) {
      order.cancelReason = "CUSTOMER_REQUEST";
      setStatus(order, "CANCELLED");
      return publicOrder(order);
    }
    order.items = order.items.filter((i) => i !== line);
    order.cancelledLines.push({
      title: line.title,
      quantity: line.quantity,
      lineTotalCents: line.lineTotalCents,
      at: new Date().toISOString(),
    });
    order.totals = orderTotals(
      order.items.reduce((n, i) => n + i.lineTotalCents, 0),
      order.shippingMethod,
    );
    return publicOrder(order);
  }),

  handle("orders.updateDelivery", ({ user, params, body }) => {
    const order = ownOrder(user!.id, params.number);
    const changes = orderChangeWindow(order.status);
    if (!changes.canChangeAddress) throw conflict(changes.reason ?? "Too late to change.");
    if (body.shippingMethod && body.shippingMethod !== order.shippingMethod) {
      if (!changes.canChangeMethod) throw conflict(changes.reason ?? "The method is fixed.");
      order.shippingMethod = body.shippingMethod;
      order.totals = orderTotals(order.totals.subtotalCents, body.shippingMethod);
    }
    order.shippingAddress = body.shippingAddress;
    order.deliveryNote = body.deliveryNote || null;
    order.deliveryPoint = null;
    return publicOrder(order);
  }),

  handle("orders.buyAgain", ({ user, params, cookies, headers }) => {
    const order = ownOrder(user!.id, params.number);
    const cart = resolveCart(user!.id, cookies, headers);
    const result: BuyAgainResult = { added: [], skipped: [] };
    for (const item of order.items) {
      const product = db.products.find((p) => p.id === item.productId && p.isActive);
      if (!product || product.stock === 0) {
        result.skipped.push({ title: item.title, reason: "Sold out" });
        continue;
      }
      const line = cart.lines.find((l) => l.productId === product.id && !l.savedAt);
      if (line) line.quantity += item.quantity;
      else {
        cart.lines.push({
          id: nextId("cit"),
          productId: product.id,
          quantity: item.quantity,
          addedPriceCents: product.priceCents,
        });
      }
      result.added.push({ title: item.title, quantity: item.quantity });
    }
    return result;
  }),

  handle("orders.returns", ({ user, params }) => {
    ownOrder(user!.id, params.number);
    return { returns: db.returns.filter((r) => r.orderNumber === params.number) };
  }),

  handle("orders.returnCreate", ({ user, params, body }) => {
    const order = ownOrder(user!.id, params.number);
    const delivered = order.history.find((h) => h.status === "DELIVERED");
    const shipped = order.history.find((h) => h.status === "SHIPPED");
    const ok = returnEligibility({
      status: order.status,
      deliveredAt: delivered ? new Date(delivered.at) : null,
      shippedAt: shipped ? new Date(shipped.at) : null,
      reason: body.reason,
      now: new Date(),
    });
    if (!ok.ok) throw conflict(ok.message);
    const items = body.items.map(({ itemId, quantity }) => {
      const line = order.items.find((i) => i.id === itemId);
      if (!line) throw badRequest("A chosen book isn't on this order.");
      if (quantity > line.quantity)
        throw conflict(`Only ${line.quantity} of "${line.title}" can be returned.`);
      return { itemId, title: line.title, quantity, unit: line.unitPriceCents };
    });
    const at = new Date().toISOString();
    const created: OrderReturn & { userId: string } = {
      id: nextId("ret"),
      number: `RT-${order.number.slice(3)}-${db.returns.filter((r) => r.orderNumber === order.number).length + 1}`,
      orderNumber: order.number,
      status: "APPROVED",
      reason: body.reason,
      resolution: body.resolution,
      description: body.description || null,
      items: items.map(({ itemId, title, quantity }) => ({ itemId, title, quantity })),
      refundCents:
        body.resolution === "REFUND" ? items.reduce((n, i) => n + i.unit * i.quantity, 0) : 0,
      photoCount: body.photos?.length ?? 0,
      needsLabel: !NO_SHIP_BACK.includes(body.reason),
      history: [
        { status: "REQUESTED", at },
        { status: "APPROVED", at },
      ],
      createdAt: at,
      userId: user!.id,
    };
    db.returns.unshift(created);
    const { userId: _u, ...rest } = created;
    return rest;
  }),

  handle("orders.returnLabel", ({ user, params }) => {
    const order = ownOrder(user!.id, params.number);
    const ret = db.returns.find((r) => r.id === params.id);
    if (!ret) throw notFound("Return");
    const label = textPdf([
      `Return label (demo)   ${ret.number}`,
      `Order ${order.number}`,
      "",
      "Shelfwise Returns",
      "Demo only: nothing to send.",
    ]);
    return new Response(label, {
      headers: { "Content-Type": "application/pdf" },
    });
  }),

  handle("tracking.get", ({ params }) => {
    const shipment = db.orders
      .flatMap((o) => o.shipments)
      .find((s) => s.trackingNumber === params.trackingNumber);
    if (!shipment) throw notFound("Parcel");
    const events = simulateTracking({
      trackingNumber: shipment.trackingNumber,
      shippedAt: new Date(shipment.shippedAt),
      now: new Date(),
      speed: 60,
    });
    return {
      carrier: shipment.carrier,
      trackingNumber: shipment.trackingNumber,
      status: events.at(-1)?.kind ?? "LABEL_CREATED",
      estimatedDelivery: shipment.estimatedDelivery,
      events,
    };
  }),

  handle("support.create", ({ user, body }) => {
    const email = user?.email ?? body.email;
    if (!email) throw badRequest("Tell us an email address to answer you at.");
    const own = body.orderNumber
      ? db.orders.find((o) => o.number === body.orderNumber && user && o.userId === user.id)
      : undefined;
    const request = {
      id: nextId("sr"),
      number: `SR-${Date.now().toString(36).toUpperCase()}`,
      topic: body.topic,
      orderNumber: own?.number ?? null,
      message: body.message,
      status: "OPEN" as const,
      answer: null,
      attachmentCount: body.attachments?.length ?? 0,
      createdAt: new Date().toISOString(),
      answeredAt: null,
      userId: user?.id ?? null,
    };
    db.requests.unshift(request);
    const { userId: _u, ...rest } = request;
    return rest;
  }),

  handle("support.list", ({ user }) => ({
    requests: db.requests.filter((r) => r.userId === user!.id).map(({ userId: _u, ...r }) => r),
  })),

  handle("admin.returns.list", () => ({
    returns: db.returns
      .filter((r) => !["REFUNDED", "REPLACEMENT_SENT", "REJECTED"].includes(r.status))
      .map(({ userId: _u, ...r }) => r),
  })),

  handle("admin.returns.update", ({ params, body }) => {
    const ret = db.returns.find((r) => r.id === params.id);
    if (!ret) throw notFound("Return");
    if (!RETURN_TRANSITIONS[ret.status].includes(body.status)) {
      throw conflict(`A return that is ${ret.status} can't become ${body.status}.`);
    }
    const at = new Date().toISOString();
    ret.status = body.status;
    ret.history.push({ status: body.status, at });
    if (body.status === "REFUND_STARTED") {
      ret.status = "REFUNDED";
      ret.history.push({ status: "REFUNDED", at });
    }
    const { userId: _u, ...rest } = ret;
    return rest;
  }),

  handle("admin.support.list", () => ({
    requests: db.requests.filter((r) => r.status === "OPEN").map(({ userId: _u, ...r }) => r),
  })),

  handle("admin.support.answer", ({ params, body }) => {
    const request = db.requests.find((r) => r.id === params.id);
    if (!request) throw notFound("Request");
    request.answer = body.answer;
    request.answeredAt = new Date().toISOString();
    request.status = body.close ? "CLOSED" : "ANSWERED";
    const { userId: _u, ...rest } = request;
    return rest;
  }),
];
