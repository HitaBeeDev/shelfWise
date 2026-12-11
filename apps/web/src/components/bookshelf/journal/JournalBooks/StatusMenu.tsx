"use client";

import type { ShelfEntry, ShelfStatus } from "@shelfwise/shared";
import { useId, useRef, useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { ACTION } from "./JournalBooks.constants";
import { StatusDot } from "./StatusDot";
import { StatusOptions } from "./StatusOptions";
import { useCloseOnOutside } from "./use-close-on-outside";

interface StatusMenuProps {
  entry: ShelfEntry;
  onMove: (status: ShelfStatus | null) => void;
  tone: keyof typeof ACTION;
}

export function StatusMenu({ entry, onMove, tone }: StatusMenuProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const label = (s: ShelfStatus | null) => (s ? t(`shelfStatus.${s}`) : t("shelf.noStatus"));
  useCloseOnOutside(open, rootRef, () => setOpen(false));

  const dismiss = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        data-status-button=""
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("journal.moveLabel", { title: entry.title, status: label(entry.status) })}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 border px-2.5 text-xs font-medium transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2",
          ACTION[tone],
        )}
      >
        <StatusDot status={entry.status} />
        {label(entry.status)}
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={cn(
            "size-3 transition-[rotate] duration-(--motion-fast)",
            open && "rotate-180",
          )}
        >
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      {open && (
        <StatusOptions
          id={menuId}
          entry={entry}
          label={label}
          onPick={(s) => {
            dismiss(true);
            onMove(s);
          }}
          onDismiss={dismiss}
        />
      )}
    </div>
  );
}
