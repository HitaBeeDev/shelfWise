"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The cover standing on a soft stage, as on the book page. */
export function StageCover({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "relative aspect-[10/11] w-full overflow-hidden rounded-md bg-surface-sunken/45",
        "transition-colors duration-(--motion-hover) group-hover:bg-surface-sunken/70",
        className,
      )}
    >
      <div className="absolute inset-x-[12%] top-[6%] bottom-[5%]">{children}</div>
    </div>
  );
}
