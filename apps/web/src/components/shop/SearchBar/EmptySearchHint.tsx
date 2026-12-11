"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

export function EmptySearchHint({ id, shown }: { id: string; shown: boolean }) {
  const t = useT();
  return (
    <p
      id={id}
      aria-live="polite"
      className={cn(
        "absolute top-full left-0 z-40 mt-1.5 rounded-sm bg-ink px-2.5 py-1.5 text-xs text-paper",
        "transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:-translate-y-1 starting:opacity-0",
        !shown && "sr-only",
      )}
    >
      {shown ? t("search.emptyHint") : ""}
    </p>
  );
}
