"use client";

import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Choice } from "./DemoPayment.types";

export function MethodOption({
  value,
  selected,
  onSelect,
  label,
  hint,
  children,
}: {
  value: Choice;
  selected: Choice;
  onSelect: (value: Choice) => void;
  label: string;
  hint: string;
  children?: ReactNode;
}) {
  const checked = value === selected;
  return (
    <div
      className={cn(
        "border border-line px-4 py-3 transition-[border-color,background-color] duration-[180ms] ease-page",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink",
        checked ? "border-ink bg-surface/60" : "hover:border-ink/50",
      )}
    >
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="radio"
          name="demo-payment-method"
          value={value}
          checked={checked}
          onChange={() => onSelect(value)}
          className="mt-0.5 size-4 shrink-0 accent-ink"
        />
        <span className="grid">
          <span className="text-sm font-medium text-ink">{label}</span>
          <span className="text-xs text-ink-muted">{hint}</span>
        </span>
      </label>
      {checked && children}
    </div>
  );
}
