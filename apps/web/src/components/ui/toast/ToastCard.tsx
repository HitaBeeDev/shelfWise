"use client";

import { useEffect } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import type { ToastItem } from "./toast.types";
import { TOAST_VARIANTS } from "./toast-variants";

export function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: number) => void;
}) {
  const { id, title, description, variant = "neutral", duration = 5000, action } = toast;
  const t = useT();

  useEffect(() => {
    if (duration === 0) return;
    // onDismiss is stable, so new toasts don't restart the timers of older ones.
    const timer = setTimeout(() => onDismiss(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, onDismiss]);

  return (
    <li
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "pointer-events-auto flex w-full items-start gap-3 rounded-md border p-4 shadow-md",
        "translate-y-0 opacity-100 transition-[translate,opacity] duration-300 ease-page",
        "motion-reduce:transition-none starting:translate-y-3 starting:opacity-0",
        TOAST_VARIANTS[variant],
      )}
    >
      <div className="grid flex-1 gap-0.5">
        <p className="text-sm font-semibold">{title}</p>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      {action && (
        <button
          type="button"
          onClick={() => {
            action.onClick();
            onDismiss(id);
          }}
          className="text-sm font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {action.label}
        </button>
      )}
      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label={t("ui.dismiss")}
        className="-m-1 grid size-6 place-items-center rounded-xs text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </li>
  );
}
