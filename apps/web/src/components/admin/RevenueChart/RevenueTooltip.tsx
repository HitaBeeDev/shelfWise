import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { cn } from "@/lib/utils";

import { parseDay } from "./parse-day";
import { plural } from "./plural";
import { dayLong, type Point } from "./revenue-chart.constants";
import { tooltipPlacement } from "./tooltip-placement";

interface RevenueTooltipProps {
  id: string;
  point: Point;
  active: number;
  count: number;
}

export function RevenueTooltip({ id, point, active, count }: RevenueTooltipProps) {
  const { edge, left } = tooltipPlacement(active, count);
  return (
    <div
      id={id}
      role="tooltip"
      className={cn(
        "pointer-events-none absolute top-0 z-10 grid min-w-36 gap-0.5 rounded-sm border border-line bg-surface px-3 py-2 text-sm shadow-md",
        edge === "mid" && "-translate-x-1/2",
        edge === "end" && "-translate-x-full",
      )}
      style={{ left }}
    >
      <span className="text-xs text-ink-muted">{dayLong.format(parseDay(point.date))}</span>
      <span className="font-medium text-ink tabular-nums">{formatCents(point.revenueCents)}</span>
      <span className="text-xs text-ink-muted">
        {plural(point.orders, "paid order", "paid orders")}
      </span>
    </div>
  );
}
