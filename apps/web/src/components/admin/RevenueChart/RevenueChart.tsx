"use client";

import { useId } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Card } from "@/components/ui/Card";

import { niceScale } from "./nice-scale";
import { parseDay } from "./parse-day";
import { dayShort, type Point } from "./revenue-chart.constants";
import { RevenuePlot } from "./RevenuePlot";
import { RevenueTable } from "./RevenueTable";
import { YAxis } from "./YAxis";

export function RevenueChart({ series }: { series: Point[] }) {
  const titleId = useId();
  const total = series.reduce((s, p) => s + p.revenueCents, 0);
  const max = Math.max(0, ...series.map((p) => p.revenueCents));
  const { top, ticks } = niceScale(max);
  const last = series.length - 1;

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
        <YAxis ticks={ticks} top={top} />
        <RevenuePlot series={series} ticks={ticks} top={top} titleId={titleId} empty={max === 0} />
        <div aria-hidden className="col-start-2 mt-2 flex justify-between text-xs text-ink-muted">
          {[0, Math.floor(last / 2), last].map((i) =>
            series[i] ? <span key={i}>{dayShort.format(parseDay(series[i].date))}</span> : null,
          )}
        </div>
      </div>
      <RevenueTable series={series} />
    </Card>
  );
}
