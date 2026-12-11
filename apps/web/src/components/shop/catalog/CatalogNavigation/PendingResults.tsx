"use client";

import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { useCatalogNavigation } from "./use-catalog-navigation";

export function PendingResults({ children }: { children: ReactNode }) {
  const { isPending } = useCatalogNavigation();
  return (
    <div
      aria-busy={isPending}
      className={cn(
        "transition-opacity duration-100 motion-reduce:transition-none",
        isPending && "pointer-events-none opacity-50",
      )}
    >
      {children}
    </div>
  );
}
