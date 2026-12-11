"use client";

import { useT } from "@/i18n/client/use-t";

interface SelectedFacetProps {
  legend: string;
  label: string;
  onRemove: () => void;
}

export function SelectedFacet({ legend, label, onRemove }: SelectedFacetProps) {
  const t = useT();
  return (
    <fieldset className="grid gap-2">
      <legend className="sr-only">{legend}</legend>
      <div className="flex items-center justify-between gap-2 rounded-sm bg-surface-sunken px-2 py-1.5 text-sm font-medium text-ink">
        <span className="min-w-0 truncate">{label}</span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={t("facet.remove", { legend, label })}
          className="grid size-6 shrink-0 place-items-center rounded-sm text-ink-muted hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:size-11"
        >
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </fieldset>
  );
}
