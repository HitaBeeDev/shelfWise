import {
  amountDue,
  applyGiftCards,
  berlinDate,
  type CheckoutQuote,
  evaluatePromoCode,
  giftCardExpiresOn,
  type GiftCardStatus,
  normalizeGiftCardCode,
  orderTotals,
  savedMethodLabel,
  type SavedPaymentMethod,
  shippingCentsFor,
  type ShippingMethod,
  simulateDemoPayment,
} from "@shelfwise/shared";

import { db, type MockGiftCard, nextId } from "../db";
import { badRequest, conflict, handle, MockHttpError, notFound } from "../define";
import { confirmMockPayment } from "./orders";

/*
 * ★ Payments, gift cards and promo codes (CHECKLIST 25.8), like the API: the demo
 * provider's confirm (the shared `simulateDemoPayment`), saved methods, gift cards with
 * balances and a wallet, and the same pricing for checkout and its quote.
 */

const today = () => berlinDate(new Date());
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function status(card: MockGiftCard): GiftCardStatus {
  if (card.deliverOn > today()) return "SCHEDULED";
  if (card.expiresOn < today()) return "EXPIRED";
  return card.balanceCents === 0 ? "USED_UP" : "ACTIVE";
}

const view = (card: MockGiftCard) => ({
  last4: card.code.slice(-4),
  status: status(card),
  initialCents: card.initialCents,
  balanceCents: card.balanceCents,
  expiresOn: card.expiresOn,
});

const findCard = (code: string) =>
  db.giftCards.find((c) => c.code === normalizeGiftCardCode(code)) ?? null;

/** The order id behind a mock client secret (`pi_mock_{orderId}_secret_mock`). */
export const orderIdOfSecret = (secret: string) =>
  /^pi_mock_(.+)_secret_mock$/.exec(secret)?.[1] ?? null;

/**
 * Checkout's totals with a promo code and gift cards, as the API's `price()`. `spend`:
 * take the money off the cards (checkout), else only look (quote).
 */
export function priceWithCodes(input: {
  subtotalCents: number;
  shippingMethod: ShippingMethod;
  promoCode?: string;
  giftCardCodes?: string[];
  useStoreCredit?: boolean;
  userId: string | null;
}): Omit<CheckoutQuote, "storeCreditCents"> & {
  problem: string | null;
  applied: { card: MockGiftCard; amountCents: number }[];
} {
  const shipping = shippingCentsFor(input.subtotalCents, input.shippingMethod);
  const promo = input.promoCode
    ? evaluatePromoCode(input.promoCode, {
        subtotalCents: input.subtotalCents,
        shippingCents: shipping,
        method: input.shippingMethod,
        today: today(),
      })
    : null;
  const discount = promo?.ok ? promo.shippingDiscountCents : 0;
  const before = orderTotals(input.subtotalCents, input.shippingMethod, {
    shippingDiscountCents: discount,
  });
  const errors: { code: string; message: string }[] = [];
  const cards: (MockGiftCard & { source: "code" | "store_credit" })[] = [];
  for (const code of input.giftCardCodes ?? []) {
    const card = findCard(code);
    const problem = !card
      ? "We don't know this gift card code."
      : cards.some((c) => c.id === card.id)
        ? "This card is applied already."
        : status(card) === "ACTIVE"
          ? null
          : `This gift card is ${status(card).toLowerCase().replace("_", " ")}.`;
    if (problem || !card) errors.push({ code: normalizeGiftCardCode(code), message: problem! });
    else cards.push({ ...card, source: "code" });
  }
  if (input.useStoreCredit && input.userId) {
    for (const card of db.giftCards) {
      if (card.walletUserId !== input.userId || status(card) !== "ACTIVE") continue;
      if (!cards.some((c) => c.id === card.id)) cards.push({ ...card, source: "store_credit" });
    }
  }
  const { applied, giftCardCents } = applyGiftCards(cards, before.totalCents);
  const totals = orderTotals(input.subtotalCents, input.shippingMethod, {
    shippingDiscountCents: discount,
    giftCardCents,
  });
  const promoError = promo && !promo.ok ? { code: promo.code, message: promo.message } : null;
  return {
    totals,
    amountDueCents: amountDue(totals),
    promo: promo?.ok
      ? { code: promo.code, description: promo.description, shippingDiscountCents: discount }
      : null,
    promoError,
    giftCards: applied.map(({ card, amountCents }) => ({
      last4: card.code.slice(-4),
      amountCents,
      remainingCents: card.balanceCents - amountCents,
      source: card.source,
    })),
    giftCardErrors: errors,
    problem: promoError?.message ?? errors[0]?.message ?? null,
    applied: applied.map(({ card, amountCents }) => ({
      card: db.giftCards.find((c) => c.id === card.id)!,
      amountCents,
    })),
  };
}

export const storeCreditOf = (userId: string | null) =>
  userId
    ? db.giftCards
        .filter((c) => c.walletUserId === userId && status(c) === "ACTIVE")
        .reduce((n, c) => n + c.balanceCents, 0)
    : 0;

const savedOf = (userId: string) => db.savedPaymentMethods.get(userId) ?? [];

const wallet = (userId: string) => {
  const cards = db.giftCards.filter((c) => c.walletUserId === userId);
  return {
    cards: cards.map((c) => ({
      ...view(c),
      id: c.id,
      addedAt: c.addedAt ?? new Date().toISOString(),
    })),
    storeCreditCents: storeCreditOf(userId),
  };
};

export const paymentHandlers = [
  handle("payments.demoConfirm", ({ user, body }) => {
    const orderId = orderIdOfSecret(body.clientSecret);
    const order = orderId ? db.orders.find((o) => o.id === orderId) : undefined;
    if (!order) throw badRequest("This payment link isn't valid.");
    if (order.status !== "PENDING") throw conflict("This order is paid already.");
    const due = amountDue(order.totals);
    let outcome;
    if (body.payment.method === "saved") {
      const savedId = body.payment.savedMethodId;
      const saved = user ? savedOf(user.id).find((m) => m.id === savedId) : undefined;
      if (!saved) throw notFound("Saved payment method");
      outcome = {
        status: "succeeded" as const,
        method: saved.type,
        label: saved.label,
        savable: null,
      };
    } else {
      outcome = simulateDemoPayment(body.payment, due);
    }
    if (outcome.status === "requires_action") {
      return { status: "requires_action" as const, message: null, paymentLabel: null };
    }
    if (outcome.status === "failed") {
      return { status: "failed" as const, message: outcome.message, paymentLabel: null };
    }
    const result = confirmMockPayment(order.id, "succeeded");
    if (!result.ok) throw conflict(result.message);
    order.payment = { method: outcome.method, label: outcome.label };
    if (user && "save" in body.payment && body.payment.save && outcome.savable) {
      const s = outcome.savable;
      const method: SavedPaymentMethod = {
        id: nextId("pm"),
        type: s.type,
        brand: s.brand,
        last4: s.last4,
        expMonth: s.expMonth,
        expYear: s.expYear,
        holder: s.holder,
        label: savedMethodLabel(s),
        createdAt: new Date().toISOString(),
      };
      db.savedPaymentMethods.set(user.id, [method, ...savedOf(user.id)].slice(0, 5));
    }
    return { status: "succeeded" as const, message: null, paymentLabel: outcome.label };
  }),

  handle("payments.methods", ({ user }) => ({ methods: savedOf(user!.id) })),

  handle("payments.removeMethod", ({ user, params }) => {
    db.savedPaymentMethods.set(
      user!.id,
      savedOf(user!.id).filter((m) => m.id !== params.id),
    );
  }),

  handle("giftCards.purchase", ({ user, body }) => {
    if (body.payment.method === "gift_card") {
      throw badRequest("A gift card can't be paid with a gift card.");
    }
    let label: string;
    if (body.payment.method === "saved") {
      const savedId = body.payment.savedMethodId;
      const saved = user ? savedOf(user.id).find((m) => m.id === savedId) : undefined;
      if (!saved) throw notFound("Saved payment method");
      label = saved.label;
    } else {
      const outcome = simulateDemoPayment(body.payment, body.amountCents);
      if (outcome.status === "requires_action") {
        return { status: "requires_action" as const, message: null, card: null };
      }
      if (outcome.status === "failed") {
        return { status: "failed" as const, message: outcome.message, card: null };
      }
      label = outcome.label;
    }
    const group = () =>
      Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join(
        "",
      );
    const card: MockGiftCard = {
      id: nextId("gc"),
      code: `SWGC-${group()}-${group()}-${group()}`,
      initialCents: body.amountCents,
      balanceCents: body.amountCents,
      deliverOn: body.deliverOn,
      expiresOn: giftCardExpiresOn(today()),
      walletUserId: null,
      addedAt: null,
    };
    db.giftCards.push(card);
    return {
      status: "succeeded" as const,
      message: null,
      card: {
        giftCardId: card.id,
        code: card.code,
        amountCents: card.initialCents,
        deliverOn: card.deliverOn,
        recipientEmail: body.recipientEmail,
        paymentLabel: label,
        design: body.design ?? "classic",
      },
    };
  }),

  handle("giftCards.balance", ({ body }) => {
    const card = findCard(body.code);
    if (!card) throw new MockHttpError(404, "Not Found", "We don't know this gift card code.");
    return view(card);
  }),

  handle("giftCards.wallet", ({ user }) => wallet(user!.id)),

  handle("giftCards.addToWallet", ({ user, body }) => {
    const card = findCard(body.code);
    if (!card || (card.walletUserId && card.walletUserId !== user!.id)) {
      throw new MockHttpError(404, "Not Found", "We don't know this gift card code.");
    }
    card.walletUserId = user!.id;
    card.addedAt = new Date().toISOString();
    return wallet(user!.id);
  }),

  handle("giftCards.removeFromWallet", ({ user, params }) => {
    const card = db.giftCards.find((c) => c.id === params.id && c.walletUserId === user!.id);
    if (card) {
      card.walletUserId = null;
      card.addedAt = null;
    }
  }),
];
