"use client";

export const icon = (d: string) => (
  <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0">
    <path
      d={d}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
