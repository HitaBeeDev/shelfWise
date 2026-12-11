"use client";

import { type ReactNode } from "react";

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="border-l-2 border-danger bg-danger/[0.05] px-3 py-2 text-sm text-danger"
    >
      {children}
    </p>
  );
}
