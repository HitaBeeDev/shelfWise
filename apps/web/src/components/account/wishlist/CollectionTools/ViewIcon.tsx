"use client";

import { type View } from "../collection/collection.types";

export function ViewIcon({ view }: { view: View }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4">
      {view === "grid" ? (
        <path
          d="M2.5 2.5h4v4h-4zM9.5 2.5h4v4h-4zM2.5 9.5h4v4h-4zM9.5 9.5h4v4h-4z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      ) : (
        <path d="M2 3.5h12M2 8h12M2 12.5h12" fill="none" stroke="currentColor" strokeWidth="1.4" />
      )}
    </svg>
  );
}
