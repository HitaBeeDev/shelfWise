import type { Order } from "@shelfwise/shared";

import { formatDateTime } from "@/lib/order-status/format-date-time";
import { ADMIN_ORDER_STATUS_LABEL } from "@/lib/order-status/order-status.constants";

/** Newest first. */
export function OrderHistory({ history }: { history: Order["history"] }) {
  return (
    <section aria-label="History" className="grid gap-2">
      <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">History</h3>
      <ol className="grid gap-1.5 border-l border-line pl-4">
        {[...history].reverse().map((event) => (
          <li key={`${event.status}-${event.at}`} className="flex justify-between gap-4">
            <span>{ADMIN_ORDER_STATUS_LABEL[event.status]}</span>
            <time dateTime={event.at} className="text-ink-muted tabular-nums">
              {formatDateTime(event.at)}
            </time>
          </li>
        ))}
      </ol>
    </section>
  );
}
