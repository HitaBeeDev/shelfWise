"use client";

import { type ReactNode, useEffect, useId } from "react";

import { useNativeDialog } from "@/lib/use-native-dialog";
import { cn } from "@/lib/utils";

import { dialogClasses } from "./dialog-classes";
import { DialogHeader } from "./DialogHeader";

interface WishlistDialogProps {
  open: boolean;
  onClose: () => void;
  kicker?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  heading?: "editorial" | "plain";
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "compact" | "form";
}

/**
 * A native <dialog> for its focus trap, Escape and inert page. Focus goes to a field marked
 * `data-autofocus`, else to the dialog itself, so no control wears a focus ring the reader
 * didn't ask for.
 */
export function WishlistDialog(props: WishlistDialogProps) {
  const { open, onClose, children, footer, heading = "editorial", size = "compact" } = props;
  const form = size === "form";
  const dialog = useNativeDialog(open, onClose);
  const titleId = useId();
  const descriptionId = useId();
  const { ref } = dialog;

  // React's autoFocus fires while the dialog is still closed, so focus is moved once shown.
  useEffect(() => {
    if (!open) return;
    const target = ref.current?.querySelector<HTMLElement>("[data-autofocus]") ?? ref.current;
    target?.focus();
  }, [open, ref]);

  return (
    <dialog
      {...dialog}
      aria-labelledby={titleId}
      aria-describedby={props.description ? descriptionId : undefined}
      tabIndex={-1}
      className={dialogClasses(form)}
    >
      <div className="grid">
        <DialogHeader
          titleId={titleId}
          descriptionId={descriptionId}
          kicker={props.kicker}
          title={props.title}
          subtitle={props.subtitle}
          description={props.description}
          heading={heading}
          sticky={form}
          onClose={onClose}
        />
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
