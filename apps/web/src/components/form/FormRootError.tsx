"use client";

import { useFormState } from "react-hook-form";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { cn } from "@/lib/utils";

/**
 * `role="alert"`, since focus doesn't move here the way it does for field errors.
 */
export function FormRootError({ className }: { className?: string }) {
  const { errors } = useFormState();
  const message = errors.root?.server?.message;
  const localize = useLocalizeMessage();
  if (!message) return null;

  return (
    <p
      role="alert"
      className={cn(
        "rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger",
        className,
      )}
    >
      {localize(message)}
    </p>
  );
}
