"use client";

import type { ShelfEntry, ShelfStatus } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { STATUS_CHOICES } from "../journal/journal.constants";
import { moveMenuFocus } from "./move-menu-focus";
import { StatusDot } from "./StatusDot";

interface StatusOptionsProps {
  id: string;
  entry: ShelfEntry;
  label: (status: ShelfStatus | null) => string;
  onPick: (status: ShelfStatus | null) => void;
  onDismiss: (returnFocus: boolean) => void;
}

export function StatusOptions({ id, entry, label, onPick, onDismiss }: StatusOptionsProps) {
  const t = useT();
  return (
    <ul
      id={id}
      role="menu"
      aria-label={t("entry.statusOf", { title: entry.title })}
      onKeyDown={(e) => {
        if (moveMenuFocus(e)) return;
        if (e.key === "Escape") e.preventDefault();
        if (e.key === "Escape" || e.key === "Tab") onDismiss(e.key === "Escape");
      }}
      className="absolute bottom-full left-0 z-20 mb-1 grid min-w-44 [animation:wl-in_180ms_cubic-bezier(0.22,1,0.36,1)] border border-ink bg-paper py-1 text-ink shadow-[0_12px_28px_-16px_rgb(23_23_20/0.45)] motion-reduce:[animation:none]"
    >
      {STATUS_CHOICES.map((s) => (
        <li key={s ?? "NONE"} role="none">
          <button
            type="button"
            role="menuitemradio"
            aria-checked={entry.status === s}
            onClick={() => onPick(s)}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-ink/6 focus-visible:bg-ink/8 focus-visible:outline-none aria-checked:font-semibold"
          >
            <StatusDot status={s} />
            {label(s)}
            {entry.status === s && (
              <svg aria-hidden viewBox="0 0 16 16" className="ml-auto size-3.5">
                <path
                  d="M3 8.5l3.2 3L13 4.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="square"
                />
              </svg>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
