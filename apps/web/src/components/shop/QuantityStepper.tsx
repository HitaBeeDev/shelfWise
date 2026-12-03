"use client";

import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  value: number;
  max: number;
  onChange: (quantity: number) => void;
  /** Names the book for screen readers: "Quantity of Dune". */
  label: string;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
  /** The number rolls when it changes (the cart drawer): 180ms through a clip. */
  rolling?: boolean;
}

/** − n + with buttons only (no free typing in a cart line, so every change is one request). */
export function QuantityStepper({
  value,
  max,
  onChange,
  label,
  size = "sm",
  disabled,
  className,
  rolling = false,
}: QuantityStepperProps) {
  const t = useT();
  const box = size === "sm" ? "size-8 text-base" : "size-11 text-lg";
  const button = cn(
    "grid place-items-center text-ink hover:bg-surface-sunken disabled:opacity-40",
    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
    box,
  );
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex items-center rounded-sm border border-line-strong bg-surface",
        className,
      )}
    >
      <button
        type="button"
        aria-label={t("common.oneLess")}
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
        className={button}
      >
        −
      </button>
      <output
        aria-live="polite"
        className={cn(
          "min-w-8 text-center text-sm tabular-nums",
          rolling && "grid h-full overflow-hidden",
        )}
      >
        {rolling ? (
          <span
            key={value}
            className="grid place-items-center transition-[translate,opacity] duration-[180ms] ease-page motion-reduce:transition-none starting:translate-y-full starting:opacity-0"
          >
            {value}
          </span>
        ) : (
          value
        )}
      </output>
      <button
        type="button"
        aria-label={t("common.oneMore")}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
        className={button}
      >
        +
      </button>
    </div>
  );
}
