"use client";

import { type MouseEvent, useEffect, useRef } from "react";

/**
 * Drives a native <dialog> from React state. `showModal()` gives focus trapping,
 * Escape to close, inert background and top-layer stacking without a library.
 */
export function useNativeDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return {
    ref,
    // Fires for Escape and for dialog.close(); keeps React state in sync.
    onClose,
    // A click whose target is the <dialog> itself landed on the backdrop.
    onClick: (event: MouseEvent<HTMLDialogElement>) => {
      if (event.target === event.currentTarget) onClose();
    },
  };
}
