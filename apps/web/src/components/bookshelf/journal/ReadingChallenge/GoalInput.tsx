"use client";

import { READING_GOAL_MAX } from "@shelfwise/shared";

interface GoalInputProps {
  id: string;
  errorId: string;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}

export function GoalInput({ id, errorId, value, invalid, onChange }: GoalInputProps) {
  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={1}
      max={READING_GOAL_MAX}
      value={value}
      autoFocus
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? errorId : undefined}
      onChange={(e) => onChange(e.currentTarget.value)}
      className="h-11 w-28 border border-[#f3f0e7]/40 bg-transparent px-3 text-2xl font-normal text-[#f3f0e7] tabular-nums transition-[border-color] duration-(--motion-fast) hover:border-[#f3f0e7] focus-visible:border-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-lime aria-invalid:border-[#ef7a68]"
    />
  );
}
