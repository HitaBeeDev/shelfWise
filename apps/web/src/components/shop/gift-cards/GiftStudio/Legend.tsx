"use client";

import { type ReactNode } from "react";

export function Legend({ children }: { children: ReactNode }) {
  return (
    <legend className="mb-3 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
      {children}
    </legend>
  );
}
