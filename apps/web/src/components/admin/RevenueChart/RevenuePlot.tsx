"use client";

import { useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { nextBarIndex } from "./next-bar-index";
import type { Point } from "./revenue-chart.constants";
import { RevenueBar } from "./RevenueBar";
import { RevenueTooltip } from "./RevenueTooltip";

interface RevenuePlotProps {
  series: Point[];
  ticks: number[];
  top: number;
  titleId: string;
  empty: boolean;
}

/** One button per day, a single tab stop that arrow keys move along. */
export function RevenuePlot({ series, ticks, top, titleId, empty }: RevenuePlotProps) {
  const [active, setActive] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState(series.length - 1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const tooltipId = useId();
  const point = active === null ? null : series[active];
  return (
    <div className="relative h-56">
      {ticks.map((t) => (
        <div
          key={t}
          aria-hidden
          className={cn("absolute inset-x-0 h-px", t === 0 ? "bg-line-strong" : "bg-line")}
          style={{ bottom: `${(t / top) * 100}%` }}
        />
      ))}
      <div
        role="group"
        aria-labelledby={titleId}
        className="absolute inset-0 flex gap-0.5"
        onMouseLeave={() => setActive(null)}
      >
        {series.map((p, i) => (
          <RevenueBar
            key={p.date}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            point={p}
            heightPercent={(p.revenueCents / top) * 100}
            focusable={i === focusIndex}
            active={active === i}
            dimmed={active !== null && active !== i}
            tooltipId={tooltipId}
            onActivate={() => setActive(i)}
            onFocusBar={() => {
              setFocusIndex(i);
              setActive(i);
            }}
            onLeave={() => setActive(null)}
            onKeyDown={(e) => {
              const to = nextBarIndex(e.key, i, series.length - 1);
              if (to === null) return;
              e.preventDefault();
              setFocusIndex(to);
              setActive(to);
              buttons.current[to]?.focus();
            }}
          />
        ))}
      </div>
      {point && active !== null && (
        <RevenueTooltip id={tooltipId} point={point} active={active} count={series.length} />
      )}
      {empty && (
        <p className="absolute inset-0 grid place-items-center text-sm text-ink-muted">
          No paid orders in the last 30 days.
        </p>
      )}
    </div>
  );
}
