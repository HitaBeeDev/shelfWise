"use client";

import { useFormState } from "react-hook-form";

import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";

import { Arrow } from "../../shop/home/Arrow";

/**
 * Can't be pressed again while the request runs, and its size never changes.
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
