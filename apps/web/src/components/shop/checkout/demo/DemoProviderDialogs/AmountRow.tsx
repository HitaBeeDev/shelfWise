"use client";

import { formatCents } from "@/components/shop/PriceTag/format-cents";

export function AmountRow({ label, amountCents }: { label: string; amountCents: number }) {
  return (
    <div className="flex items-baseline justify-between rounded-sm bg-surface-sunken px-4 py-3">
      <span className="text-sm text-ink-muted">{label}</span>
      <span className="font-serif text-2xl font-semibold tabular-nums">
        {formatCents(amountCents)}
      </span>
    </div>
  );
}
