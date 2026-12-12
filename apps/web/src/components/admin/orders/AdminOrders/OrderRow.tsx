import type { EndpointResponse } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/order-status/format-date-time";
import {
  ADMIN_ORDER_STATUS_LABEL,
  ORDER_STATUS_TONE,
} from "@/lib/order-status/order-status.constants";
import { cn } from "@/lib/utils";

interface OrderRowProps {
  order: EndpointResponse<"admin.orders.list">["items"][number];
  selected: boolean;
  onOpen: () => void;
}

export function OrderRow({ order, selected, onOpen }: OrderRowProps) {
  return (
    <tr
      onClick={onOpen}
      className={cn("cursor-pointer hover:bg-surface-sunken", selected && "bg-surface-sunken")}
    >
      <th scope="row" className="px-4 py-3 font-normal">
        {/* The real control for keyboard and screen readers; the row click is a shortcut. */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          aria-haspopup="dialog"
          className="rounded-sm font-mono whitespace-nowrap text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:py-1"
        >
          {order.number}
        </button>
      </th>
      <td className="px-4 py-3 whitespace-nowrap text-ink-muted tabular-nums">
        {formatDateTime(order.createdAt)}
      </td>
      <td className="max-w-56 truncate px-4 py-3" title={order.email}>
        {order.email}
      </td>
      <td className="px-4 py-3 text-right tabular-nums">{order.itemCount}</td>
      <td className="px-4 py-3 text-right font-medium tabular-nums">
        {formatCents(order.totalCents)}
      </td>
      <td className="px-4 py-3">
        <Badge variant={ORDER_STATUS_TONE[order.status]}>
          {ADMIN_ORDER_STATUS_LABEL[order.status]}
        </Badge>
      </td>
    </tr>
  );
}
