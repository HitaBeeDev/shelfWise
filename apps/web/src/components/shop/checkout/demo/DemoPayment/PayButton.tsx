"use client";

import { type ReactNode } from "react";

import { Arrow } from "@/components/shop/home/Arrow";
import { cn } from "@/lib/utils";

import { actionArrow, stepAction } from "../../checkout-styles";

export function PayButton({
  busy,
  onClick,
  children,
}: {
  busy: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-busy={busy || undefined}
      className={cn(stepAction(), "w-full sm:w-auto")}
    >
      {children}
      {busy ? (
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
        />
      ) : (
        <Arrow className={actionArrow} />
      )}
    </button>
  );
}
