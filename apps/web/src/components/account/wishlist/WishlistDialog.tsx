"use client";

import { type ReactNode, useEffect, useId } from "react";

import { useT } from "@/i18n/client";
import { useNativeDialog } from "@/lib/use-native-dialog";
import { cn } from "@/lib/utils";

/**
 * ★ The collection's compact editorial dialog (new list, manage list, a book's options):
 * a native <dialog> (focus trap, Escape, inert page, focus returned on close), square, on
 * paper with a 1px ink frame. A small uppercase kicker over the title in the italic serif;
 * the body's sections sit on thin rules.
 *
 * Opening: opacity 0 → 1 and 8px → 0 over 240ms; closing: a plain fade over 150ms
 * (`@starting-style` and discrete transitions, no keyframes). Reduced motion: no motion.
 */
export function WishlistDialog({
  open,
  onClose,
  kicker,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  kicker: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const dialog = useNativeDialog(open, onClose);
  const t = useT();
  const titleId = useId();
  const descriptionId = useId();
  const { ref } = dialog;

  // Once shown, focus goes to the field marked `data-autofocus` (React's autoFocus fires
  // while the dialog is still closed); without one, the browser's choice stands.
  useEffect(() => {
    if (open) ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [open, ref]);

  return (
    <dialog
      {...dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-none border border-ink bg-paper p-0 text-ink",
        "shadow-[0_24px_48px_-24px_rgb(23_23_20/0.45)]",
        // Closed: a fade only (150ms). Open: rises 8px as it fades in (240ms).
        "opacity-0 open:opacity-100 starting:open:translate-y-2 starting:open:opacity-0",
        "transition-[translate,opacity,display,overlay] transition-discrete duration-150 ease-page open:duration-240",
        "backdrop:bg-[#171714]/35 backdrop:opacity-0 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
        "backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-150 open:backdrop:duration-240",
        "motion-reduce:transition-none motion-reduce:backdrop:transition-none",
      )}
    >
      <div className="grid">
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 pt-4 pb-3.5">
          <div className="grid min-w-0 gap-1">
            <p className="text-[0.6875rem] font-semibold tracking-[0.08em] text-ink-muted uppercase">
              {kicker}
            </p>
            <h2
              id={titleId}
              className="font-editorial text-[1.75rem] leading-[1.05] [overflow-wrap:anywhere] italic"
            >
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
            className="-mr-1.5 grid size-9 shrink-0 place-items-center text-ink-muted transition-colors duration-(--motion-fast) hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-4">
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </header>
        <div className="grid divide-y divide-line">{children}</div>
        {footer && (
          <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3.5">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}

/** One section of a dialog: a small label, then its controls. */
export function DialogSection({
  label,
  children,
  id,
}: {
  label: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section aria-labelledby={id} className="grid gap-2.5 px-5 py-4">
      <h3 id={id} className="text-xs font-semibold tracking-[0.06em] uppercase">
        {label}
      </h3>
      {children}
    </section>
  );
}

/** The collection's rectangular buttons: ink (the one main action) or an ink outline. */
export const squareButton = (tone: "ink" | "outline" | "quiet" = "outline") =>
  cn(
    "inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-medium whitespace-nowrap",
    "transition-[background-color,color,border-color] duration-(--motion-fast) ease-page",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50",
    tone === "ink" && "bg-ink text-paper hover:bg-ink/85",
    tone === "outline" && "border border-ink text-ink hover:bg-ink hover:text-paper",
    tone === "quiet" && "text-ink-muted hover:text-ink",
  );

/** The collection's square text field. */
export const squareField =
  "h-10 w-full min-w-0 border border-ink/40 bg-transparent px-3 text-sm text-ink placeholder:text-ink-muted/80 transition-[border-color] duration-(--motion-fast) hover:border-ink focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink aria-invalid:border-danger";
