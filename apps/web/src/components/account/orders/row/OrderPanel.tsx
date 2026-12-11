import { hasInvoice, type Order, type OrderSummary } from "@shelfwise/shared";

import { InvoiceButton } from "@/components/account/InvoiceButton";

import { OrderPanelActions } from "./OrderPanelActions";
import { OrderPanelItem } from "./OrderPanelItem";
import { OrderPanelPending } from "./OrderPanelPending";
import { OrderPanelTotals } from "./OrderPanelTotals";

/**
 * Addresses, payment and changes stay on the full order page.
 */
export function OrderPanel({
  summary,
  order,
  failed,
  onRetry,
}: {
  summary: OrderSummary;
  order: Order | undefined;
  failed: boolean;
  onRetry: () => void;
}) {
  if (!order) return <OrderPanelPending failed={failed} onRetry={onRetry} />;

  return (
    <div className="grid gap-5 bg-ink/[0.035] px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-10">
      <ul className="grid content-start divide-y divide-line">
        {order.items.map((item) => (
          <OrderPanelItem key={item.id} item={item} />
        ))}
      </ul>

      <div className="grid content-start gap-4">
        <OrderPanelTotals order={order} />
        <OrderPanelActions order={order} number={summary.number} />
        {hasInvoice(order.status) && (
          <div className="[&_button]:h-9 [&_button]:rounded-none [&_button]:border [&_button]:border-ink [&_button]:bg-transparent [&_button]:px-3 [&_button]:text-xs [&_button]:font-semibold [&_button]:tracking-[0.06em] [&_button]:text-ink [&_button]:uppercase [&_button]:shadow-none [&_button:hover]:bg-ink [&_button:hover]:text-paper">
            <InvoiceButton orderNumber={order.number} />
          </div>
        )}
      </div>
    </div>
  );
}
