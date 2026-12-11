"use client";

import { type ReactNode } from "react";

/**
 * Takes focus when its step comes in.
 */
export function StepHeading({ title, lead }: { title: string; lead?: ReactNode }) {
  return (
    <header className="grid gap-1">
      <h2
        data-step-heading=""
        tabIndex={-1}
        className="text-[1.625rem] leading-tight font-semibold tracking-[-0.02em] outline-none"
      >
        {title}
        <span className="text-vermilion">.</span>
      </h2>
      {lead && <p className="text-[0.9375rem] text-ink-muted">{lead}</p>}
    </header>
  );
}
