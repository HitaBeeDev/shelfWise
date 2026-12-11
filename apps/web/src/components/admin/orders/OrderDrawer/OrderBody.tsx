import type { Order } from "@shelfwise/shared";

import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/order-status/format-date-time";
import {
  ADMIN_ORDER_STATUS_LABEL,
  CANCEL_REASON_LABEL,
  ORDER_STATUS_TONE,
} from "@/lib/order-status/order-status.constants";

import { OrderBooks } from "./OrderBooks";
import { OrderCustomer } from "./OrderCustomer";
import { OrderHistory } from "./OrderHistory";

export function OrderBody({ order }: { order: Order }) {
  return (
    <div className="grid gap-6 text-sm">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={ORDER_STATUS_TONE[order.status]}>
            {ADMIN_ORDER_STATUS_LABEL[order.status]}
          </Badge>
          {order.cancelReason && (
            <span className="text-ink-muted">{CANCEL_REASON_LABEL[order.cancelReason]}</span>
          )}
        </div>
        <p className="text-ink-muted">Placed {formatDateTime(order.createdAt)}</p>
      </div>
      <OrderCustomer order={order} />
      <OrderBooks order={order} />
      <OrderHistory history={order.history} />
    </div>
  );
}
