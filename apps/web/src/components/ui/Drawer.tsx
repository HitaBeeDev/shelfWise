"use client";

import { type ReactNode, useId } from "react";

import { useT } from "@/i18n/client";
import { useNativeDialog } from "@/lib/use-native-dialog";
import { cn } from "@/lib/utils";

const sides = {
  right: cn(
    "mr-0 ml-auto h-dvh max-h-dvh w-full max-w-md border-l",
    "translate-x-full open:translate-x-0 starting:open:translate-x-full",
  ),
  left: cn(
    "mr-auto ml-0 h-dvh max-h-dvh w-full max-w-sm border-r",
    "-translate-x-full open:translate-x-0 starting:open:-translate-x-full",
  ),
  bottom: cn(
    "mt-auto mb-0 max-h-[85dvh] w-full max-w-none rounded-t-lg border-t",
    "translate-y-full open:translate-y-0 starting:open:translate-y-full",
  ),
} as const;

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  side?: keyof typeof sides;
  children?: ReactNode;
  /** Sticks to the bottom, e.g. the cart total and checkout button. */
  footer?: ReactNode;
  className?: string;
}

/** Side sheet for the cart and the mobile filter panel. A native modal <dialog>. */
export function Drawer({
  open,
  onClose,
  title,
  side = "right",
  children,
  footer,
  className,
}: DrawerProps) {
  const dialog = useNativeDialog(open, onClose);
  const t = useT();
  const titleId = useId();

  return (
    <dialog
      {...dialog}
      aria-labelledby={titleId}
      className={cn(
        "border-line bg-surface p-0 text-ink shadow-lg",
        "transition-[translate,display,overlay] transition-discrete duration-300 ease-page",
        "backdrop:opacity-0 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
        "backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-300",
        "motion-reduce:transition-none",
        sides[side],
        className,
      )}
    >
      <div className="flex h-full max-h-[inherit] flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <h2 id={titleId} className="font-serif text-xl">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="-mr-2 grid size-8 place-items-center rounded-sm text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-4">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
        {footer && <footer className="border-t border-line px-5 py-4">{footer}</footer>}
      </div>
    </dialog>
  );
}
