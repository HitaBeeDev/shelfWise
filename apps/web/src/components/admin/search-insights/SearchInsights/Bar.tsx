"use client";

export function Bar({ value, max }: { value: number; max: number }) {
  return (
    <span aria-hidden className="block h-2 w-full max-w-40 rounded-r-[4px] bg-surface-sunken">
      <span
        className="block h-full rounded-r-[4px] bg-chart"
        style={{ width: `${max ? (value / max) * 100 : 0}%` }}
      />
    </span>
  );
}
