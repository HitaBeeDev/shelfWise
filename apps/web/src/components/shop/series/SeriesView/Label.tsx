import type { ReactNode } from "react";

export function Label({ children }: { children: ReactNode }) {
  return (
    <p className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">{children}</p>
  );
}
