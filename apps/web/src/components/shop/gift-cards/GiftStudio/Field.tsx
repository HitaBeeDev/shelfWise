"use client";

import { type ReactNode } from "react";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { cn } from "@/lib/utils";

import { ErrorTag } from "./ErrorTag";

export function Field({
  id,
  label,
  aside,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  aside?: ReactNode;
  hint?: string;
  error?: string;
  className?: string;
  children: (props: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
}) {
  const localize = useLocalizeMessage();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cn("grid min-w-0 content-start gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {aside}
      </div>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy || undefined,
      })}
      {hint && (
        <p id={`${id}-hint`} className="text-xs opacity-80">
          {hint}
        </p>
      )}
      {error && <ErrorTag id={`${id}-error`}>{localize(error)}</ErrorTag>}
    </div>
  );
}
