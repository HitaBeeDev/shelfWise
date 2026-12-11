import type { EndpointResponse } from "@shelfwise/shared";
import Link from "next/link";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { formatDate } from "@/lib/order-status/format-date";

import { ordersFor } from "./orders-for";

export function CustomerRow({
  customer: c,
}: {
  customer: EndpointResponse<"admin.customers.list">["items"][number];
}) {
  return (
    <tr className="hover:bg-surface-sunken">
      <th scope="row" className="max-w-72 px-4 py-2.5 font-normal">
        <span className="block truncate font-medium text-ink">{c.name}</span>
        <a
          href={`mailto:${c.email}`}
          className="block truncate text-xs text-ink-muted hover:text-accent hover:underline"
        >
          {c.email}
        </a>
      </th>
      <td className="px-4 py-2.5 text-right tabular-nums">
        {c.orderCount > 0 ? (
          <Link
            href={ordersFor(c.email)}
            className="text-accent underline-offset-4 hover:underline"
            aria-label={`${c.orderCount} orders by ${c.name}`}
          >
            {c.orderCount}
          </Link>
        ) : (
          <span className="text-ink-muted">0</span>
        )}
      </td>
      <td className="px-4 py-2.5 text-right font-medium tabular-nums">
        {formatCents(c.lifetimeValueCents)}
      </td>
      <td className="px-4 py-2.5">
        {c.lastOrderNumber ? (
          <Link
            href={ordersFor(c.lastOrderNumber)}
            className="font-mono text-xs text-ink underline-offset-4 hover:underline"
          >
            {c.lastOrderNumber}
          </Link>
        ) : (
          <span className="text-ink-muted">–</span>
        )}
      </td>
      <td className="px-4 py-2.5 whitespace-nowrap text-ink-muted">{formatDate(c.createdAt)}</td>
    </tr>
  );
}
