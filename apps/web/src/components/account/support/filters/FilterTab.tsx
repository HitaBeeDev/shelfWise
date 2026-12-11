"use client";

import { cn } from "@/lib/utils";

interface FilterTabProps {
  label: string;
  count: number;
  on: boolean;
  first: boolean;
  onSelect: () => void;
}

export function FilterTab({ label, count, on, first, onSelect }: FilterTabProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onSelect}
      className={cn(
        "relative -mb-px h-10 px-2 text-sm transition-colors duration-(--motion-fast) first:pl-0",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
        on ? "text-ink" : "text-ink-muted hover:text-ink",
      )}
    >
      {label} <span className="text-ink-muted tabular-nums">{count}</span>
      <span
        aria-hidden
        className={cn(
          "absolute right-2 bottom-0 h-0.5 origin-left bg-vermilion",
          first ? "left-0" : "left-2",
          "transition-[scale,opacity] duration-220 ease-page motion-reduce:transition-none",
          on ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0",
        )}
      />
    </button>
  );
}
