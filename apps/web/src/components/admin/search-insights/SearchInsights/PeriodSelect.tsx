"use client";

import { useId } from "react";

import { Select } from "@/components/ui/Select";

import { PERIODS } from "./SearchInsights.constants";

export function PeriodSelect({
  days,
  onChange,
}: {
  days: number;
  onChange: (days: number) => void;
}) {
  const id = useId();
  return (
    <div className="grid max-w-48 gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
        Period
      </label>
      <Select id={id} value={days} onChange={(e) => onChange(Number(e.target.value))}>
        {PERIODS.map((d) => (
          <option key={d} value={d}>
            Last {d} days
          </option>
        ))}
      </Select>
    </div>
  );
}
