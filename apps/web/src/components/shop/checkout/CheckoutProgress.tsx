"use client";

import { useT } from "@/i18n/client";

/**
 * ★ "Step 2 of 5 · Addresses" above the checkout steps, with a thin bar that fills as the
 * reader moves on (CHECKLIST: motion that reassures). It counts the real steps, payment
 * included, so it stays right if a step is added. A progressbar for screen readers too,
 * though the steps' own headings already say where focus is.
 */
export function CheckoutProgress({ current, titles }: { current: number; titles: string[] }) {
  const t = useT();
  const total = titles.length;
  const index = Math.min(Math.max(current, 0), total - 1);
  const label = t("progress.step", { current: index + 1, total });
  const title = titles[index] ?? "";

  return (
    <div className="grid gap-2">
      <p className="flex items-baseline gap-2 text-sm">
        <span className="font-medium text-ink">{label}</span>
        <span aria-hidden className="text-ink-muted">
          ·
        </span>
        <span className="text-ink-muted">{title}</span>
      </p>
      <div
        role="progressbar"
        aria-label={t("progress.label")}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
        aria-valuetext={`${label}: ${title}`}
        className="h-1 overflow-hidden rounded-full bg-surface-sunken"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300 ease-emphasis motion-reduce:transition-none"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>
    </div>
  );
}
