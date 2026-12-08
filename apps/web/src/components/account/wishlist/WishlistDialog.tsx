"use client";

import { type ReactNode, useEffect, useId } from "react";

import { useT } from "@/i18n/client";
import { useNativeDialog } from "@/lib/use-native-dialog";
import { cn } from "@/lib/utils";

/**
 * ★ The collection's compact dialog (new list, manage list, a book's options): a native
 * <dialog> (focus trap, Escape, inert page, focus returned on close), square, on paper
 * with a 1px ink frame, 24px inside, its sections on thin rules. Two headings:
 * "editorial" (a small uppercase kicker over the title in the italic serif) and "plain"
 * (a settings dialog: the title in the grotesk with the vermilion stop, what it is about
 * in the italic serif under it).
 *
 * Opening: opacity 0 → 1, 8px → 0 and 98.5% → 100% over 240ms, the backdrop (35% ink)
 * over 180ms; closing: a plain fade over 150ms (`@starting-style` and discrete
 * transitions, no keyframes). Reduced motion: no motion. On opening, focus goes to a
 * field marked `data-autofocus`, else to the dialog itself, so no control wears a focus
 * ring the reader didn't ask for; Tab goes on into it.
 */
export function WishlistDialog({
  open,
  onClose,
  kicker,
  title,
  subtitle,
  description,
  children,
  footer,
  heading = "editorial",
  size = "compact",
}: {
  open: boolean;
  onClose: () => void;
  kicker?: ReactNode;
  title: ReactNode;
  /** "plain" heading: the thing being managed, in the italic serif under the title. */
  subtitle?: ReactNode;
  heading?: "editorial" | "plain";
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /**
   * "form": a wider dialog for a form (540px) on a lighter backdrop, its header and
   * footer pinned while the fields scroll on short screens.
   */
  size?: "compact" | "form";
}) {
  const form = size === "form";
  const dialog = useNativeDialog(open, onClose);
  const t = useT();
  const titleId = useId();
  const descriptionId = useId();
  const { ref } = dialog;

  // Once shown, focus goes to the field marked `data-autofocus` (React's autoFocus fires
  // while the dialog is still closed); without one, the browser's choice stands.
  useEffect(() => {
    if (!open) return;
    const target = ref.current?.querySelector<HTMLElement>("[data-autofocus]") ?? ref.current;
    target?.focus();
  }, [open, ref]);

  return (
    <dialog
      {...dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      tabIndex={-1}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain",
        form ? "max-w-[540px]" : "max-w-md",
        "rounded-none border border-ink bg-paper p-0 text-ink outline-none",
        "shadow-[0_18px_40px_-24px_rgb(23_23_20/0.35)]",
        // Closed: a fade only (150ms). Open: rises 8px and grows from 98.5% as it fades in (240ms).
        "opacity-0 open:opacity-100 starting:open:translate-y-2 starting:open:scale-[0.985] starting:open:opacity-0",
        "transition-[translate,scale,opacity,display,overlay] transition-discrete duration-150 ease-page open:duration-240",
        form ? "backdrop:bg-[#171714]/30" : "backdrop:bg-[#171714]/35",
        "backdrop:opacity-0 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
        "backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-150 open:backdrop:duration-180",
        "motion-reduce:transition-none motion-reduce:backdrop:transition-none",
      )}
    >
      <div className="grid">
        <header
          className={cn(
            "flex items-start justify-between gap-4 border-b border-line px-6 pt-5 pb-4",
            form && "sticky top-0 z-10 bg-paper",
          )}
        >
          <div className="grid min-w-0 gap-1">
            {kicker && (
              <p className="text-[0.6875rem] font-semibold tracking-[0.08em] text-ink-muted uppercase">
                {kicker}
              </p>
            )}
            {heading === "plain" ? (
              <h2
                id={titleId}
                className="text-[1.375rem] leading-tight font-semibold tracking-[-0.02em]"
              >
                {title}
                <span className="text-vermilion">.</span>
              </h2>
            ) : (
              <h2
                id={titleId}
                className="font-editorial text-[1.75rem] leading-[1.05] [overflow-wrap:anywhere] italic"
              >
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="truncate font-editorial text-lg leading-tight text-ink-muted italic">
                {subtitle}
              </p>
            )}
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
            className="-mt-1 -mr-2 grid size-9 shrink-0 place-items-center text-ink-muted transition-colors duration-(--motion-fast) hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-4">
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </header>
        <div className="grid divide-y divide-line">{children}</div>
        {footer && (
          <footer
            className={cn(
              "flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t border-line px-6 py-3",
              form && "sticky bottom-0 z-10 bg-paper",
            )}
          >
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
    <section aria-labelledby={id} className="grid gap-2 px-6 py-3.5">
      <h3
        id={id}
        className="text-[0.6875rem] font-semibold tracking-[0.08em] text-ink-muted uppercase"
      >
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
