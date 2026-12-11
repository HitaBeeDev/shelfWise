import type { Order } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";

import { OrderBookRow } from "./OrderBookRow";
import { Row } from "./Row";

export function OrderBooks({ order }: { order: Order }) {
  const { totals } = order;
  return (
    <section aria-label="Books" className="grid gap-2">
      <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Books</h3>
      {order.items.some((i) => i.gift) && (
        <p className="rounded-sm bg-warning-soft px-3 py-2 text-xs text-warning">
          Gift order: wrap the marked books and add their cards.
        </p>
      )}
      <ul className="divide-y divide-line rounded-md border border-line">
        {order.items.map((item) => (
          <OrderBookRow key={item.id} item={item} />
        ))}
      </ul>
      <dl className="grid gap-1">
        <Row label="Subtotal">{formatCents(totals.subtotalCents)}</Row>
        <Row label="Shipping">
          {totals.shippingCents === 0 ? "Free" : formatCents(totals.shippingCents)}
        </Row>
        <Row label="Total">
          <span className="font-semibold">{formatCents(totals.totalCents)}</span>
        </Row>
        <Row label="incl. 7% VAT">{formatCents(totals.vatCents)}</Row>
      </dl>
    </section>
  );
}
