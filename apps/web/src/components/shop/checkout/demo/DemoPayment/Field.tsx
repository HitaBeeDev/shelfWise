"use client";

import { type ReactNode, useId } from "react";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { cn } from "@/lib/utils";

export function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error: string | undefined;
  className?: string;
  children: (id: string, invalid: boolean) => ReactNode;
}) {
  const id = useId();
  const localize = useLocalizeMessage();
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-sm text-ink">
        {label}
      </label>
      {children(id, Boolean(error))}
      {error && <p className="text-xs text-danger">{localize(error)}</p>}
    </div>
  );
}
