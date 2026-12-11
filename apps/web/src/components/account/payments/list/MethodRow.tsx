"use client";

import type { SavedPaymentMethod } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { isExpired } from "../data/is-expired";
import { paymentMark } from "../data/payment-mark";
import { MethodMeta } from "./MethodMeta";

interface MethodRowProps {
  method: SavedPaymentMethod;
  leaving: boolean;
  onRemove: (method: SavedPaymentMethod) => void;
}

export function MethodRow({ method, leaving, onRemove }: MethodRowProps) {
  const t = useT();
  return (
    <li
      data-id={method.id}
      data-st-out={leaving ? "" : undefined}
      inert={leaving}
      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-4"
    >
      <span
        aria-hidden
        className="grid h-7 w-12 shrink-0 place-items-center border border-line text-[0.625rem] font-bold tracking-[0.06em]"
      >
        {paymentMark(method)}
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          <span className="tabular-nums">{method.label}</span>
          {isExpired(method.expMonth, method.expYear) && (
            <span className="border border-danger/40 px-1.5 text-[0.6875rem] font-semibold tracking-[0.08em] text-danger uppercase">
              {t("methods.expired")}
            </span>
          )}
        </p>
        <MethodMeta {...method} />
      </div>
      <button
        type="button"
        onClick={() => onRemove(method)}
        className="ml-auto text-sm text-ink-muted underline-offset-4 transition-colors duration-(--motion-fast) hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {t("common.remove")}
        <span className="sr-only"> {method.label}</span>
      </button>
    </li>
  );
}
