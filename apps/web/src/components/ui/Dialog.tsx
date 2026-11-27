"use client";

import { type ReactNode, useId } from "react";

import { useT } from "@/i18n/client";
import { useNativeDialog } from "@/lib/use-native-dialog";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Action buttons, right-aligned. */
  footer?: ReactNode;
  className?: string;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
}: DialogProps) {
  const dialog = useNativeDialog(open, onClose);
  const t = useT();
  const titleId = useId();
  const descriptionId = useId();

  return (
    <dialog
      {...dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg border border-line bg-surface p-0 text-ink shadow-lg",
        "translate-y-2 opacity-0 open:translate-y-0 open:opacity-100",
        "starting:open:translate-y-2 starting:open:opacity-0",
        "transition-[translate,opacity,display,overlay] transition-discrete duration-200 ease-page",
        "backdrop:opacity-0 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
        "backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200",
        "motion-reduce:transition-none",
        className,
      )}
    >
      <div className="grid gap-4 p-6">
        <header className="flex items-start justify-between gap-4">
          <div className="grid gap-1">
            <h2 id={titleId} className="font-serif text-2xl leading-tight">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-sm text-ink-muted">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="-mt-1 -mr-2 grid size-8 shrink-0 place-items-center rounded-sm text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-4">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </header>
        {children}
        {footer && <footer className="flex justify-end gap-2 pt-2">{footer}</footer>}
      </div>
    </dialog>
  );
}
