"use client";

import { type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Item({
  k,
  className,
  children,
}: {
  k: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div data-item="" style={{ "--k": k } as CSSProperties} className={cn("min-w-0", className)}>
      {children}
    </div>
  );
}
