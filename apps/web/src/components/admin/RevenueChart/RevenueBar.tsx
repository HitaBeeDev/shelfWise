import type { KeyboardEvent, Ref } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { cn } from "@/lib/utils";

import { parseDay } from "./parse-day";
import { plural } from "./plural";
import { dayLong, type Point } from "./revenue-chart.constants";

interface RevenueBarProps {
  point: Point;
  heightPercent: number;
  focusable: boolean;
  active: boolean;
  dimmed: boolean;
  tooltipId: string;
  ref: Ref<HTMLButtonElement>;
  onActivate: () => void;
  onFocusBar: () => void;
  onLeave: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
}

export function RevenueBar({
  point: p,
  heightPercent,
  focusable,
  active,
  dimmed,
  tooltipId,
  ref,
  onActivate,
  onFocusBar,
  onLeave,
  onKeyDown,
}: RevenueBarProps) {
  const label = `${dayLong.format(parseDay(p.date))}: ${formatCents(p.revenueCents)}, ${plural(p.orders, "order", "orders")}`;
  return (
    <button
      ref={ref}
      type="button"
      tabIndex={focusable ? 0 : -1}
      aria-label={label}
      aria-describedby={active ? tooltipId : undefined}
      onMouseEnter={onActivate}
      onFocus={onFocusBar}
      onBlur={onLeave}
      onKeyDown={onKeyDown}
      className="relative flex h-full min-w-0 flex-1 items-end justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {/* Hover band: the whole column is the hit target, not just the bar */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-0 rounded-sm bg-surface-sunken opacity-0 transition-opacity motion-reduce:transition-none",
          active && "opacity-60",
        )}
      />
      <span
        aria-hidden
        className={cn(
          "relative w-full max-w-6 rounded-t-[4px] bg-chart transition-opacity motion-reduce:transition-none",
          dimmed && "opacity-55",
        )}
        style={{ height: `${heightPercent}%` }}
      />
    </button>
  );
}
