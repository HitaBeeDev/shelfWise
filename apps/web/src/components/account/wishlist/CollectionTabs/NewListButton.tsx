"use client";

import { useT } from "@/i18n/client/use-t";

export function NewListButton({ onNew }: { onNew: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onNew}
      className="group/new relative h-10 shrink-0 px-3 text-sm font-medium text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
    >
      {t("wishView.new")}
      <span
        aria-hidden
        className="absolute inset-x-3 bottom-2 h-px origin-left scale-x-0 bg-ink transition-[scale] duration-(--motion-fast) ease-page group-hover/new:scale-x-100"
      />
    </button>
  );
}
