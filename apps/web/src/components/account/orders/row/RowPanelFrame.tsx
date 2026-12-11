"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function RowPanelFrame({
  id,
  label,
  open,
  children,
}: {
  id: string;
  label: string;
  open: boolean;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      role="region"
      aria-label={label}
      inert={!open}
      className={cn(
        "grid transition-[grid-template-rows] ease-page motion-reduce:transition-none",
        open ? "grid-rows-[1fr] duration-[320ms]" : "grid-rows-[0fr] duration-[250ms]",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          className={cn(
            "transition-[opacity,translate] ease-page motion-reduce:transition-none",
            open
              ? "translate-y-0 opacity-100 delay-75 duration-[220ms]"
              : "-translate-y-1.5 opacity-0 duration-[120ms]",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
