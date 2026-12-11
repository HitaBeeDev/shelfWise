import { formatCents } from "@/components/shop/PriceTag/format-cents";

import { parseDay } from "./parse-day";
import { dayLong, type Point } from "./revenue-chart.constants";

/** The same numbers as text, newest first. */
export function RevenueTable({ series }: { series: Point[] }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-accent underline-offset-4 select-none hover:underline">
        Show as table
      </summary>
      <div className="mt-3 max-h-80 overflow-auto rounded-sm border border-line">
        <table className="w-full text-left">
          <caption className="sr-only">Daily revenue, last 30 days</caption>
          <thead className="sticky top-0 bg-surface-sunken text-xs text-ink-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                Day
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Paid orders
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Revenue
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line tabular-nums">
            {[...series].reverse().map((p) => (
              <tr key={p.date}>
                <th scope="row" className="px-3 py-1.5 font-normal">
                  {dayLong.format(parseDay(p.date))}
                </th>
                <td className="px-3 py-1.5 text-right">{p.orders}</td>
                <td className="px-3 py-1.5 text-right">{formatCents(p.revenueCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
