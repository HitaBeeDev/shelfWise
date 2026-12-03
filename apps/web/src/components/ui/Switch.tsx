"use client";

import { cn } from "@/lib/utils";

/**
 * An on/off switch with its label (`role="switch"`, so screen readers say on / off).
 * The whole label is clickable. In the shop's rectangular language: a 46×24 frame with a
 * 2px border, a square block that slides across and an acid-lime field when on (220ms). The "on" block
 * and border stay rich black in every theme, so they read on lime.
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
          "group/switch relative h-6 w-[2.875rem] shrink-0 border-2 border-ink/50 bg-transparent",
          "transition-[background-color,border-color] duration-(--motion-standard) ease-page",
          "hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "disabled:opacity-60",
          "aria-checked:border-[#171714] aria-checked:bg-lime",
        )}
      >
        <span
          aria-hidden
          className="absolute top-0.5 left-0.5 size-4 bg-ink/60 transition-[translate,background-color] duration-(--motion-standard) ease-page group-aria-checked/switch:translate-x-[1.375rem] group-aria-checked/switch:bg-[#171714]"
        />
      </button>
      {children}
    </label>
  );
}
