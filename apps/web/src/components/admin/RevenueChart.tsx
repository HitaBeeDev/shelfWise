"use client";

import type { AdminKpis } from "@shelfwise/shared";
import { type KeyboardEvent, useId, useRef, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

type Point = AdminKpis["revenueSeries"][number];

const dayShort = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const dayLong = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});
const euroAxis = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const euroAxisCompact = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** `YYYY-MM-DD` is a Berlin calendar day: read it as a local date, not as UTC midnight. */
function parseDay(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y!, m! - 1, d);
}

/** A clean axis: about four steps of 1, 2, 2.5 or 5 × 10ⁿ cents, ending at or above `max`. */
export function niceScale(maxCents: number): { top: number; ticks: number[] } {
  if (maxCents <= 0) return { top: 100_00, ticks: [0, 50_00, 100_00] };
  const rough = maxCents / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * magnitude).find((s) => s >= rough)!;
  const top = Math.ceil(maxCents / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}

function axisLabel(cents: number, top: number) {
  return (top >= 10_000_00 ? euroAxisCompact : euroAxis).format(cents / 100);
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Daily paid revenue for the last 30 days: one column per day, hover or arrow keys for detail. */
export function RevenueChart({ series }: { series: Point[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState(series.length - 1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const tooltipId = useId();
  const titleId = useId();

  const total = series.reduce((s, p) => s + p.revenueCents, 0);
  const max = Math.max(0, ...series.map((p) => p.revenueCents));
  const { top, ticks } = niceScale(max);
  const point = active === null ? null : series[active];
  const last = series.length - 1;

  function move(e: KeyboardEvent, from: number) {
    const to =
      e.key === "ArrowRight"
        ? Math.min(last, from + 1)
        : e.key === "ArrowLeft"
          ? Math.max(0, from - 1)
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (to === null) return;
    e.preventDefault();
    setFocusIndex(to);
    setActive(to);
    buttons.current[to]?.focus();
  }

  // Keep the tooltip inside the plot near either edge.
  const edge = active === null ? "mid" : active < 4 ? "start" : active > last - 4 ? "end" : "mid";

  return (
    <Card className="grid gap-5">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 id={titleId} className="text-sm text-ink-muted">
          Daily revenue · last 30 days
        </h3>
        <p className="text-sm text-ink-muted">
          Total <span className="font-medium text-ink tabular-nums">{formatCents(total)}</span>
        </p>
      </header>

      <div className="grid grid-cols-[auto_1fr] gap-x-3">
        {/* Y axis labels, aligned to the gridlines */}
        <div aria-hidden className="relative h-56 text-right text-xs text-ink-muted tabular-nums">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 block translate-y-1/2 leading-none"
              style={{ bottom: `${(t / top) * 100}%` }}
            >
              {axisLabel(t, top)}
            </span>
          ))}
          {/* Sizes the column to the widest label */}
          <span className="invisible block">{axisLabel(top, top)}</span>
        </div>

        <div className="relative h-56">
          {/* Gridlines: hairline, solid, recessive */}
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
            {series.map((p, i) => {
              const height = (p.revenueCents / top) * 100;
              const label = `${dayLong.format(parseDay(p.date))}: ${formatCents(p.revenueCents)}, ${plural(p.orders, "order", "orders")}`;
              return (
                <button
                  key={p.date}
                  ref={(el) => {
                    buttons.current[i] = el;
                  }}
                  type="button"
                  tabIndex={i === focusIndex ? 0 : -1}
                  aria-label={label}
                  aria-describedby={active === i ? tooltipId : undefined}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => {
                    setFocusIndex(i);
                    setActive(i);
                  }}
                  onBlur={() => setActive(null)}
                  onKeyDown={(e) => move(e, i)}
                  className="relative flex h-full min-w-0 flex-1 items-end justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {/* Hover band: the whole column is the hit target, not just the bar */}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-0 rounded-sm bg-surface-sunken opacity-0 transition-opacity motion-reduce:transition-none",
                      active === i && "opacity-60",
                    )}
                  />
                  <span
                    aria-hidden
                    className={cn(
                      "relative w-full max-w-6 rounded-t-[4px] bg-chart transition-opacity motion-reduce:transition-none",
                      active !== null && active !== i && "opacity-55",
                    )}
                    style={{ height: `${height}%` }}
                  />
                </button>
              );
            })}
          </div>

          {point && active !== null && (
            <div
              id={tooltipId}
              role="tooltip"
              className={cn(
                "pointer-events-none absolute top-0 z-10 grid min-w-36 gap-0.5 rounded-sm border border-line bg-surface px-3 py-2 text-sm shadow-md",
                edge === "mid" && "-translate-x-1/2",
                edge === "end" && "-translate-x-full",
              )}
              style={{
                left:
                  edge === "start"
                    ? `${(active / series.length) * 100}%`
                    : edge === "end"
                      ? `${((active + 1) / series.length) * 100}%`
                      : `${((active + 0.5) / series.length) * 100}%`,
              }}
            >
              <span className="text-xs text-ink-muted">{dayLong.format(parseDay(point.date))}</span>
              <span className="font-medium text-ink tabular-nums">
                {formatCents(point.revenueCents)}
              </span>
              <span className="text-xs text-ink-muted">
                {plural(point.orders, "paid order", "paid orders")}
              </span>
            </div>
          )}

          {max === 0 && (
            <p className="absolute inset-0 grid place-items-center text-sm text-ink-muted">
              No paid orders in the last 30 days.
            </p>
          )}
        </div>

        {/* X axis: first, middle and last day */}
        <div aria-hidden className="col-start-2 mt-2 flex justify-between text-xs text-ink-muted">
          {[0, Math.floor(last / 2), last].map((i) =>
            series[i] ? <span key={i}>{dayShort.format(parseDay(series[i].date))}</span> : null,
          )}
        </div>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-accent underline-offset-4 select-none hover:underline">
          Show as table
        </summary>
        <div className="mt-3 max-h-80 overflow-y-auto rounded-sm border border-line">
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
    </Card>
  );
}
