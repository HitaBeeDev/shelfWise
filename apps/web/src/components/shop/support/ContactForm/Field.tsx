"use client";

import { type ReactNode } from "react";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";

export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  const localize = useLocalizeMessage();
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-sm text-ink">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-danger">
          {localize(error)}
        </p>
      )}
    </div>
  );
}
