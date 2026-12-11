"use client";

import { type ReactNode, useId } from "react";

export function FilterField({
  label,
  children,
}: {
  label: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
        {label}
      </label>
      {children(id)}
    </div>
  );
}
