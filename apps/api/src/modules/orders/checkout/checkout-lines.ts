import { BOOK_VAT_RATE_BPS, type BookFormat } from "@shelfwise/shared";

export interface CheckoutCartLine {
  quantity: number;
  isGift: boolean;
  giftMessage: string | null;
  product: {
    id: string;
    title: string;
    authorNames: string;
    format: BookFormat;
    isbn: string;
    priceCents: number;
    stock: number;
    isActive: boolean;
  };
}

/** Frozen: what the receipt and invoice will always show. */
export interface OrderLineSnapshot {
  productId: string;
  title: string;
  authorNames: string;
  format: BookFormat;
  isbn: string;
  unitPriceCents: number;
  quantity: number;
  vatRateBps: number;
  isGift: boolean;
  giftMessage: string | null;
}

export type CheckoutLines =
  | { ok: true; items: OrderLineSnapshot[]; subtotalCents: number }
  | { ok: false; problem: "EMPTY" }
  | { ok: false; problem: "SOLD_OUT" | "NOT_ENOUGH_STOCK"; titles: string[] };

/**
 * Fixed book prices: every line is priced from `Product.priceCents` now, never from the
 * cart line or the request. Stock is checked here only to fail fast; the authoritative
 * check is the conditional update in the payment webhook.
 */
export function checkoutLines(lines: readonly CheckoutCartLine[]): CheckoutLines {
  if (lines.length === 0) return { ok: false, problem: "EMPTY" };
  const soldOut = lines.filter((l) => !l.product.isActive || l.product.stock <= 0);
  if (soldOut.length > 0) {
    return { ok: false, problem: "SOLD_OUT", titles: soldOut.map((l) => l.product.title) };
  }
  const short = lines.filter((l) => l.quantity > l.product.stock);
  if (short.length > 0) {
    return { ok: false, problem: "NOT_ENOUGH_STOCK", titles: short.map((l) => l.product.title) };
  }
  const items = lines.map(({ quantity, isGift, giftMessage, product }): OrderLineSnapshot => ({
    productId: product.id,
    title: product.title,
    authorNames: product.authorNames,
    format: product.format,
    isbn: product.isbn,
    unitPriceCents: product.priceCents,
    quantity,
    vatRateBps: BOOK_VAT_RATE_BPS,
    isGift,
    giftMessage: isGift ? giftMessage : null,
  }));
  const subtotalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
  return { ok: true, items, subtotalCents };
}
