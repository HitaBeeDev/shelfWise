"use client";

import { type ReactNode } from "react";

export function DialogSection({
  label,
  children,
  id,
}: {
  label: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section aria-labelledby={id} className="grid gap-2 px-6 py-3.5">
      <h3
        id={id}
        className="text-[0.6875rem] font-semibold tracking-[0.08em] text-ink-muted uppercase"
      >
        {label}
      </h3>
      {children}
    </section>
  );
}
