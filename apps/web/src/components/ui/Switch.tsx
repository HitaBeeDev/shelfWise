"use client";

import { cn } from "@/lib/utils";

/**
 * An on/off switch with its label (`role="switch"`, so screen readers say on / off).
 * The whole label is clickable.
 */
export function Switch({
  checked,
  onChange,
  disabled,
  children,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      className={cn("inline-flex cursor-pointer items-center gap-3 text-sm text-ink", className)}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full border border-line-strong bg-surface transition-colors",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "disabled:opacity-60",
          "aria-checked:border-ink aria-checked:bg-ink",
          "after:absolute after:top-0.5 after:left-0.5 after:size-3.5 after:rounded-full after:bg-ink-muted after:transition-transform",
          "aria-checked:after:translate-x-4 aria-checked:after:bg-paper motion-reduce:after:transition-none",
        )}
      />
      {children}
    </label>
  );
}
