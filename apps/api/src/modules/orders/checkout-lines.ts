import { BOOK_VAT_RATE_BPS, type BookFormat } from "@shelfwise/shared";

/** A cart line with its product as it is in the database right now. */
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

/** One frozen order line: what the receipt and the invoice will always show. */
export interface OrderLineSnapshot {
  productId: string;
  title: string;
  authorNames: string;
  format: BookFormat;
  isbn: string;
  unitPriceCents: number;
  quantity: number;
  vatRateBps: number;
  /** Gift options travel with the line, as chosen in the cart. */
  isGift: boolean;
  giftMessage: string | null;
}

export type CheckoutLines =
  | { ok: true; items: OrderLineSnapshot[]; subtotalCents: number }
  | { ok: false; problem: "EMPTY" }
  | { ok: false; problem: "SOLD_OUT" | "NOT_ENOUGH_STOCK"; titles: string[] };

/**
 * ★ The order lines for a cart, priced at checkout (CHECKLIST 14.1). Pure.
 *
 * Buchpreisbindung: every line's price is `Product.priceCents` **now**, never anything
 * stored on the cart line and never anything from the request. Stock is checked here too
 * (CHECKLIST 14.3 "fast failure for the customer"); the authoritative check is the
 * conditional stock update in the payment webhook.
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
