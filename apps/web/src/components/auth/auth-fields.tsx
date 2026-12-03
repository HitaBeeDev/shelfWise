"use client";

import type { ReactNode } from "react";
import { useFormState } from "react-hook-form";

import { useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";

import { Arrow } from "../shop/home/Arrow";

/*
 * The account forms' controls, shared by sign-in and register so the two stay one design
 * (the plain class strings are in auth-styles.ts, which server components can read too).
 */

/** A field with the focus line drawn under it (vermilion while the field is invalid). */
export function Underlined({ children }: { children: ReactNode }) {
  return (
    <span className="group/field relative block">
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-ink transition-transform duration-[180ms] ease-page group-focus-within/field:scale-x-100 group-has-[[aria-invalid=true]]/field:bg-vermilion-deep motion-reduce:transition-none"
      />
    </span>
  );
}

/**
 * The one lime button: full width, 50px, "LABEL →". While the request runs the arrow
 * gives way to a small spinner, the label says so, and the button can't be pressed again;
 * the page moves on only when the server has said yes. Its size never changes.
 */
export function AuthSubmit({ label, busy }: { label: MessageKey; busy: MessageKey }) {
  const { isSubmitting } = useFormState();
  const t = useT();
  return (
    <button
      type="submit"
      disabled={isSubmitting}
      aria-busy={isSubmitting || undefined}
      className="group/submit flex h-[3.125rem] w-full items-center justify-between gap-4 bg-lime px-5 text-[0.8125rem] font-semibold tracking-[0.06em] text-[#171714] uppercase transition-[background-color,scale] duration-[180ms] ease-page hover:bg-[#d0dc66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.985] active:duration-[80ms] disabled:cursor-wait motion-reduce:transition-none"
    >
      <span aria-live="polite">{isSubmitting ? t(busy) : t(label)}</span>
      {isSubmitting ? (
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
        />
      ) : (
        <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/submit:translate-x-1 motion-reduce:transition-none" />
      )}
    </button>
  );
}
