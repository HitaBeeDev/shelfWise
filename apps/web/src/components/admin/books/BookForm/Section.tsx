"use client";

import type { ReactNode } from "react";

export function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-5 border-b border-line pb-8 last-of-type:border-b-0 lg:grid-cols-[14rem_1fr] lg:gap-10">
      <div className="grid content-start gap-1">
        <h2 className="font-serif text-xl">{title}</h2>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      <div className="grid content-start gap-5">{children}</div>
    </section>
  );
}
