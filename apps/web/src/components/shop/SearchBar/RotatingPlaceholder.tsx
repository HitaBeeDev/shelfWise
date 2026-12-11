"use client";

import { cn } from "@/lib/utils";

import { useRotatingPlaceholder } from "./use-rotating-placeholder";

interface RotatingPlaceholderProps {
  placeholders: readonly string[];
  inUse: boolean;
  shown: boolean;
  className: string;
}

export function RotatingPlaceholder(props: RotatingPlaceholderProps) {
  const { placeholders, inUse, shown, className } = props;
  const index = useRotatingPlaceholder(placeholders, inUse);
  if (!shown) return null;
  return (
    <span
      key={index}
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 flex items-center truncate text-ink-muted",
        "transition-[opacity,translate] duration-700 ease-page starting:translate-y-1.5 starting:opacity-0",
        className,
      )}
    >
      {placeholders[index % placeholders.length]}
    </span>
  );
}
