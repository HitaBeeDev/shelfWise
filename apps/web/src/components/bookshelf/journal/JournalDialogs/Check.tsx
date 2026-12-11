"use client";

import { useId } from "react";

export function Check({
  name,
  defaultChecked,
  label,
  description,
}: {
  name: string;
  defaultChecked: boolean;
  label: string;
  description?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 shrink-0 accent-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      />
      <label htmlFor={id} className="grid gap-0.5 text-sm text-ink">
        {label}
        {description && <span className="text-xs text-ink-muted">{description}</span>}
      </label>
    </div>
  );
}
