"use client";

import type { ShelfEntry } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { ACTION } from "./JournalBooks.constants";

export function EditButton({
  entry,
  onEdit,
  tone,
}: {
  entry: ShelfEntry;
  onEdit: () => void;
  tone: keyof typeof ACTION;
}) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-haspopup="dialog"
      aria-label={t("journal.options", { title: entry.title })}
      title={t("common.edit")}
      className={cn(
        "grid size-8 place-items-center border transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2",
        ACTION[tone],
      )}
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
        <path
          d="M10.5 3l2.5 2.5-7 7H3.5V10z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
