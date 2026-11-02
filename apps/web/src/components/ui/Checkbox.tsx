import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

interface CheckboxProps extends Omit<ComponentProps<"input">, "type"> {
  label: ReactNode;
  description?: ReactNode;
}

/** Native checkbox, so it works in forms and with RHF `register()` without extra wiring. */
export function Checkbox({ label, description, className, id, ...props }: CheckboxProps) {
  return (
    <label className={cn("group flex cursor-pointer items-start gap-2.5 text-sm", className)}>
      <span className="relative mt-0.5 grid size-4 shrink-0 place-items-center">
        <input
          type="checkbox"
          id={id}
          className={cn(
            "peer size-4 cursor-pointer appearance-none rounded-xs border border-line-strong bg-surface",
            "transition-colors checked:border-accent checked:bg-accent",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger",
          )}
          {...props}
        />
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="pointer-events-none absolute size-3 text-accent-ink opacity-0 peer-checked:opacity-100"
        >
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </span>
      <span className="grid gap-0.5">
        <span className="text-ink">{label}</span>
        {description && <span className="text-xs text-ink-muted">{description}</span>}
      </span>
    </label>
  );
}
