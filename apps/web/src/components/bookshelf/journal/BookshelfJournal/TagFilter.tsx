"use client";

import { useT } from "@/i18n/client/use-t";

interface TagFilterProps {
  tags: string[];
  tag: string | null;
  onChange: (tag: string | null) => void;
}

export function TagFilter({ tags, tag, onChange }: TagFilterProps) {
  const t = useT();
  if (tags.length === 0) return null;
  return (
    <div role="group" aria-label={t("shelfView.tag")} className="flex flex-wrap gap-x-3 gap-y-1">
      {tags.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={tag === name}
          onClick={() => onChange(tag === name ? null : name)}
          className="text-xs text-ink-muted underline-offset-2 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:underline"
        >
          #{name}
        </button>
      ))}
    </div>
  );
}
