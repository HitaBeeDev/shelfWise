"use client";

import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { CopyButton } from "./CopyButton";
import { TestCredential } from "./TestCredentials.types";

/**
 */
export function TestCredentialList({
  rows,
  action,
  className,
}: {
  rows: TestCredential[];
  action?: (row: TestCredential) => ReactNode;
  className?: string;
}) {
  return (
    <dl className={cn("grid text-sm", className)}>
      {rows.map((row) => (
        <div
          key={row.id}
          className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-4 border-b border-line py-1.5 last:border-0"
        >
          <dt className="text-ink-muted">{row.label}</dt>
          <dd className="flex min-w-0 flex-wrap items-center gap-x-2">
            <span className={cn("select-all", row.mono && "font-mono")}>{row.value}</span>
            <CopyButton value={row.value} label={row.label} />
            {action?.(row)}
            {row.hint && <span className="text-xs text-ink-muted">{row.hint}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
