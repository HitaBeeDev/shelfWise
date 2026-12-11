"use client";

import type { ShelfStatus } from "@shelfwise/shared";

/** Shape, not just colour: open, half, full or dashed. */
export function StatusDot({ status }: { status: ShelfStatus | null }) {
  return (
    <svg aria-hidden viewBox="0 0 10 10" className="size-2.5 shrink-0">
      {status === "READ" ? (
        <circle cx="5" cy="5" r="4" fill="currentColor" />
      ) : status === "READING" ? (
        <>
          <circle cx="5" cy="5" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <path d="M5 1.5a3.5 3.5 0 010 7z" fill="currentColor" />
        </>
      ) : status === "WANT_TO_READ" ? (
        <circle cx="5" cy="5" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
      ) : (
        <circle
          cx="5"
          cy="5"
          r="3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="1.5 1.5"
        />
      )}
    </svg>
  );
}
