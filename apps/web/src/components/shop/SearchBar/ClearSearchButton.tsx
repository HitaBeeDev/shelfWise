"use client";

import { useT } from "@/i18n/client/use-t";

/** Clears the words only: suggestions close, focus stays in the box. */
export function ClearSearchButton({ onClear }: { onClear: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      aria-label={t("search.clear")}
      onClick={onClear}
      className="grid size-8 shrink-0 place-items-center rounded-full text-ink-muted transition-colors duration-(--motion-press) hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
        <path
          d="M4 4l8 8M12 4l-8 8"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
